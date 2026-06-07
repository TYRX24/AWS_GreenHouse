/* ============================================================
   app.jsx — root shell + router, single shared data stream
   ============================================================ */
function App() {
  const { useState } = React;
  const [page, setPage] = useState("dashboard");
  const gh = useGreenhouse(2000);

  const View = { dashboard: Dashboard, arsitektur: Arsitektur, histori: Histori, detail: DetailSensor }[page];

  return (
    <div className="app">
      <div className="panel">
        <TopBar page={page} setPage={setPage} />
        <div className="body">
          <Rail page={page} setPage={setPage} />
          <div className="page">
            <View gh={gh} setPage={setPage} />
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
