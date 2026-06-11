/* ============================================================
   data.jsx — Live simulated greenhouse telemetry
   Random-walk sensor values + threshold / status helpers.
   Exposes: useGreenhouse(), SENSORS, statusOf(), fmt()
   ============================================================ */

// ---- Sensor catalogue (melon hidroponik) -------------------
// ranges follow agronomic targets for hydroponic melon
const SENSORS = {
  suhu: {
    key: "suhu", label: "Suhu Udara", short: "Suhu", unit: "°C",
    icon: "thermometer", source: "DHT22",
    decimals: 1, min: 18, max: 40,
    // optimal 26–30, warn just outside, crit far out
    bands: { ok: [25, 31], warn: [22, 34] },
    nominal: 28.4, drift: 0.08, vol: 0.45,
  },
  kelembapan: {
    key: "kelembapan", label: "Kelembapan Udara", short: "Kelembapan", unit: "%",
    icon: "droplet", source: "DHT22",
    decimals: 0, min: 30, max: 100,
    bands: { ok: [65, 80], warn: [55, 88] },
    nominal: 72, drift: 0.08, vol: 1.0,
  },
  ph: {
    key: "ph", label: "pH Larutan Nutrisi", short: "pH", unit: "",
    icon: "flask", source: "Sensor pH",
    decimals: 2, min: 4, max: 8,
    bands: { ok: [5.8, 6.4], warn: [5.5, 6.8] },
    nominal: 6.1, drift: 0.08, vol: 0.035,
  },
  tds: {
    key: "tds", label: "TDS / Nutrisi", short: "TDS", unit: "ppm",
    icon: "beaker", source: "Sensor TDS",
    decimals: 0, min: 600, max: 2000,
    bands: { ok: [1100, 1500], warn: [950, 1650] },
    nominal: 1280, drift: 0.08, vol: 8,
  },
};

const SENSOR_LIST = Object.values(SENSORS);

// ---- Status classification ---------------------------------
function statusOf(key, v) {
  const s = SENSORS[key];
  if (!s) return "ok";
  const [okLo, okHi] = s.bands.ok;
  const [wLo, wHi] = s.bands.warn;
  if (v >= okLo && v <= okHi) return "ok";
  if (v >= wLo && v <= wHi) return "warn";
  return "crit";
}
const STATUS_LABEL = { ok: "Normal", warn: "Waspada", crit: "Kritis" };

function fmt(key, v) {
  const s = SENSORS[key];
  if (!s) return v;
  return v.toLocaleString("id-ID", {
    minimumFractionDigits: s.decimals,
    maximumFractionDigits: s.decimals,
  });
}

// clamp helper
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- Seed history so charts look populated immediately -----
function seedSeries(s, n) {
  const out = [];
  let v = s.nominal;
  for (let i = 0; i < n; i++) {
    v += (s.nominal - v) * 0.05 + (Math.random() - 0.5) * s.vol * 2.2;
    v = clamp(v, s.min, s.max);
    out.push(v);
  }
  return out;
}

const HISTORY_LEN = 80;

// ---- API config --------------------------------------------
const API_BASE = "http://13.216.83.228:8080/api";

// ---- Hook --------------------------------------------------
function useGreenhouse(intervalMs = 2000) {
  const { useState, useEffect, useRef } = React;

  const [now, setNow] = useState(() => Date.now());
  const [tick, setTick] = useState(0);

  const stateRef = useRef(null);
  if (stateRef.current === null) {
    const series = {};
    const current = {};
    SENSOR_LIST.forEach((s) => {
      series[s.key] = seedSeries(s, HISTORY_LEN);
      current[s.key] = series[s.key][series[s.key].length - 1];
    });
    stateRef.current = { series, current, startedAt: Date.now(), packets: 0 };
  }

  const [conn, setConn] = useState({
    online: false, rssi: -58, qos: 1, latency: 42, broker: "localhost:3000",
  });

  // map API field names to frontend sensor keys
  const apiMap = { temperature: "suhu", humidity: "kelembapan", ph: "ph", tds: "tds" };

  // fetch history on mount to populate series
  useEffect(() => {
    fetch(`${API_BASE}/sensor/history`)
      .then((r) => r.json())
      .then((rows) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const st = stateRef.current;
        // clear seeded data and fill from real history (oldest first)
        SENSOR_LIST.forEach((s) => { st.series[s.key] = []; });
        [...rows].reverse().forEach((row) => {
          Object.entries(apiMap).forEach(([apiKey, sensorKey]) => {
            if (row[apiKey] != null) {
              st.series[sensorKey].push(row[apiKey]);
              if (st.series[sensorKey].length > HISTORY_LEN)
                st.series[sensorKey].shift();
            }
          });
        });
        // set current from latest row
        const latest = rows[0];
        Object.entries(apiMap).forEach(([apiKey, sensorKey]) => {
          if (latest[apiKey] != null) st.current[sensorKey] = latest[apiKey];
        });
        st.packets = rows.length;
        setTick((t) => t + 1);
      })
      .catch(() => {});
  }, []);

  // poll latest every intervalMs
  useEffect(() => {
    const id = setInterval(() => {
      const start = Date.now();
      fetch(`${API_BASE}/sensor/latest`)
        .then((r) => r.json())
        .then((row) => {
          if (!row || !row.temperature) return;
          const latency = Date.now() - start;
          const st = stateRef.current;
          Object.entries(apiMap).forEach(([apiKey, sensorKey]) => {
            if (row[apiKey] != null) {
              st.current[sensorKey] = row[apiKey];
              st.series[sensorKey].push(row[apiKey]);
              if (st.series[sensorKey].length > HISTORY_LEN)
                st.series[sensorKey].shift();
            }
          });
          st.packets += 1;
          setConn((c) => ({ ...c, online: true, latency }));
          setNow(Date.now());
          setTick((t) => t + 1);
        })
        .catch(() => {
          setConn((c) => ({ ...c, online: false }));
        });
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  const st = stateRef.current;
  return {
    tick, now,
    current: st.current,
    series: st.series,
    packets: st.packets,
    uptimeMs: now - st.startedAt,
    conn,
  };
}

function fmtUptime(ms) {
  const totalMin = Math.floor(ms / 60000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d > 0) return `${d}h ${h}j ${m}m`;
  return `${h}j ${m}m`;
}

function fmtClock(t) {
  return new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

Object.assign(window, {
  SENSORS, SENSOR_LIST, statusOf, STATUS_LABEL, fmt, fmtUptime, fmtClock,
  useGreenhouse, HISTORY_LEN,
});
