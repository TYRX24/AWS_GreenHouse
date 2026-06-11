/* ============================================================
   architecture.jsx — interactive 4-layer IoT architecture
   Addresses dosen feedback: 3-layer -> 4-layer, justifikasi,
   peran/jobdesc per layer, Gambar 3 reclassification.
   ============================================================ */
const LAYERS = [
  {
    key: "perception", n: 1, name: "Perception Layer", id: "Lapis Persepsi",
    icon: "cpu", roleHw: true, role: "Hardware · Perception",
    desc: "Lapisan paling bawah yang mengambil data fisik lingkungan & nutrisi greenhouse, serta mengendalikan aktuator secara otomatis.",
    nodes: [
      { icon: "thermometer", label: "2× DHT22", sub: "Suhu & kelembapan" },
      { icon: "flask", label: "Sensor pH", sub: "Keasaman nutrisi" },
      { icon: "beaker", label: "Sensor TDS", sub: "Konsentrasi nutrisi" },
      { icon: "cpu", label: "ESP32-WROOM-32D", sub: "Mikrokontroler pusat" },
      { icon: "fan", label: "Kipas & Exhaust", sub: "Aktuator otomatis" },
    ],
    note: "Sebelumnya disebut Sensing Layer; diselaraskan menjadi Perception Layer sesuai Blueprint Juknis.",
  },
  {
    key: "transport", n: 2, name: "Transport Layer", id: "Lapis Transport",
    icon: "wifi", roleHw: true, role: "Hardware · Connectivity",
    desc: "Lapisan komunikasi yang mengirim data sensor dari perangkat ke server melalui jaringan internet secara real-time.",
    nodes: [
      { icon: "wifi", label: "WiFi", sub: "Konektivitas ESP32" },
      { icon: "signal", label: "MQTT", sub: "QoS 1 · Publish/Subscribe" },
    ],
    note: "Sebelumnya disebut Network Layer; diselaraskan menjadi Transport Layer sesuai Blueprint Juknis.",
  },
  {
    key: "processing", n: 3, name: "Processing Layer", id: "Lapis Pemrosesan",
    icon: "server", roleHw: false, role: "Software · Backend",
    desc: "Lapisan yang menerima, memvalidasi, mengolah, dan menyimpan data sensor sebelum diteruskan ke aplikasi. Menjadi otak pemrosesan sistem.",
    nodes: [
      { icon: "broker", label: "MQTT Broker", sub: "Message routing" },
      { icon: "code", label: "Express.js", sub: "Node.js · REST API · JWT" },
      { icon: "database", label: "MySQL", sub: "Penyimpanan data" },
    ],
    note: "Revisi utama: MQTT Broker, Server (Express.js), dan MySQL dipindah dari Application ke Processing Layer.",
    justif: true,
  },
  {
    key: "application", n: 4, name: "Application Layer", id: "Lapis Aplikasi",
    icon: "code", roleHw: false, role: "Software · Frontend",
    desc: "Lapisan antarmuka yang menyajikan data monitoring kepada pengguna melalui dashboard web interaktif, real-time, dan responsif.",
    nodes: [
      { icon: "dashboard", label: "React.js", sub: "Dashboard / Frontend" },
    ],
    note: "Sesuai revisi Gambar 3: hanya React.js (Frontend) yang berada di Application Layer.",
  },
];

// connectors shown between bands (index i sits below LAYERS[i])
const CONNECTORS = [
  { label: "MQTT Publish · WiFi", icon: "wifi" },             // perception -> transport
  { label: "MQTT Subscribe · QoS 1", icon: "broker" },        // transport -> processing
  { label: "REST API · JSON / WebSocket", icon: "code" },     // processing -> application
];

const JUSTIF = [
  {
    icon: "database", title: "Mengapa MySQL?",
    body: "MySQL dipilih sebagai basis data relasional yang ringan namun matang. Data sensor greenhouse bersifat terstruktur dan time-series (suhu, kelembapan, pH, TDS, status aktuator), sehingga skema relasional memudahkan query histori, agregasi, dan pelaporan. MySQL juga terintegrasi native dengan Node.js/Express melalui driver mysql2, mendukung transaksi ACID untuk menjaga integritas data, serta bersifat open-source, stabil, dan hemat sumber daya.",
    tags: ["Relasional", "Time-series", "ACID", "Integrasi Node.js", "Open-source"],
  },
  {
    icon: "signal", title: "Mengapa MQTT QoS 1?",
    body: "QoS 1 (at least once) menjamin setiap paket data sensor sampai ke broker minimal satu kali — penting agar pembacaan monitoring tidak hilang saat koneksi WiFi tidak stabil. QoS 0 (at most once) berisiko kehilangan data, sedangkan QoS 2 (exactly once) menambah overhead handshake 4 langkah yang tidak sebanding untuk telemetri periodik. QoS 1 memberi keseimbangan optimal antara keandalan dan efisiensi bandwidth.",
    tags: ["At least once", "Andal", "Efisien", "Anti data-loss"],
  },
];

function Arsitektur({ gh }) {
  const { useState } = React;
  const [sel, setSel] = useState("processing");
  const active = LAYERS.find((l) => l.key === sel);

  return (
    <div className="view">
      <div className="page-head">
        <div className="eyebrow"><Icon name="layers" size={15} /> Model Arsitektur · Revisi Mayor</div>
        <h2>Arsitektur Sistem 4-Lapis</h2>
        <p>Perception · Transport · Processing · Application — struktur diselaraskan dengan Blueprint Juknis. Klik tiap lapisan untuk melihat detail komponen, peran, dan justifikasi.</p>
      </div>

      <div className="revbar">
        <span className="badge3">3-Layer</span>
        <Icon name="arrow" size={16} style={{ color: "var(--ink-3)" }} />
        <span className="badge4">4-Layer</span>
        <span className="txt">Narasi & diagram diperbarui dari <b>3-lapis</b> menjadi <b>4-lapis</b> dengan menambahkan <b>Processing Layer</b> sebagai pemisah eksplisit antara transport dan aplikasi.</span>
      </div>

      <div className="arch">
        {/* ---- layer stack ---- */}
        <div className="layer-stack">
          {LAYERS.map((l, i) => (
            <React.Fragment key={l.key}>
              <div
                className={"layer-band" + (l.key === "processing" ? " proc" : "") + (sel === l.key ? " sel" : "")}
                onClick={() => setSel(l.key)}
              >
                <div className="lhead">
                  <div className="layer-num">{l.n}</div>
                  <div className="layer-title">
                    <b>{l.name}</b>
                    <span>{l.id}</span>
                  </div>
                  <span className={"role-tag" + (l.roleHw ? " hw" : "")}>{l.role}</span>
                </div>
                <div className="nodes">
                  {l.nodes.map((nd) => (
                    <div className="node-chip" key={nd.label}>
                      <div className="nico"><Icon name={nd.icon} size={16} /></div>
                      <div><b>{nd.label}</b><span>{nd.sub}</span></div>
                    </div>
                  ))}
                </div>
              </div>
              {i < LAYERS.length - 1 && (
                <div className="connector">
                  <div className="spine"></div>
                  <span className="proto-pill">
                    <Icon name={CONNECTORS[i].icon} size={13} /> {CONNECTORS[i].label}
                  </span>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* ---- detail panel ---- */}
        <div className="arch-detail">
          <div className="ad-head">
            <div className="layer-num" style={{ background: "linear-gradient(135deg,var(--green-1),var(--green-2))", color: "#fff" }}>{active.n}</div>
            <div><b>{active.name}</b><span>{active.id}</span></div>
          </div>
          <p className="ad-desc">{active.desc}</p>

          <div className="ad-label">Komponen</div>
          <div className="nodes" style={{ flexDirection: "column", gap: 8 }}>
            {active.nodes.map((nd) => (
              <div className="node-chip" key={nd.label} style={{ width: "100%" }}>
                <div className="nico"><Icon name={nd.icon} size={16} /></div>
                <div><b>{nd.label}</b><span>{nd.sub}</span></div>
              </div>
            ))}
          </div>

          <div className="ad-label">Peran / Job Desc</div>
          <span className={"role-tag" + (active.roleHw ? " hw" : "")}>{active.role}</span>

          <div className="ad-label">Catatan Revisi</div>
          <div className="ad-note">
            <Icon name="check" size={16} />
            <span>{active.note}</span>
          </div>

          {active.justif && (
            <>
              <div className="ad-label">Justifikasi Ilmiah</div>
              {JUSTIF.map((j) => (
                <div className="justif-card" key={j.title}>
                  <div className="jh">
                    <div className="jico"><Icon name={j.icon} size={15} /></div>
                    <b>{j.title}</b>
                  </div>
                  <p>{j.body}</p>
                  <div className="tag-row">
                    {j.tags.map((t) => <span className="tag" key={t}>{t}</span>)}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
window.Arsitektur = Arsitektur;
