import { useEffect, useState } from "react";
import api from "../lib/api";
import Section from "./Section";

const COLS = [["name", "Item"], ["opening", "Opening"], ["added", "Added"], ["adjusted", "Adjusted"], ["sold", "Sold"], ["unsold", "Open/cancelled"], ["closing", "Balance"], ["cash", "Cash (KES)"]];
const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);

export default function StockReport() {
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  function load() {
    setError("");
    setData(null);
    api
      .get("/admin/stock-report", { params: { start, end } })
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.error || "Could not load the stock report."));
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  function download() {
    const lines = [COLS.map((c) => c[1]), ...data.rows.map((r) => COLS.map(([k]) => r[k] ?? ""))];
    const csv = lines.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `stock-report-${data.start}-to-${data.end}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const incomplete = data && (!data.trackingSince || new Date(`${data.start}T00:00:00+03:00`) < new Date(data.trackingSince));
  const input = "border-2 border-ink/15 dark:border-ink-line dark:bg-ink-soft rounded-lg px-2 py-1";
  const button = "rounded-lg bg-amber text-ink border-2 border-ink text-sm font-semibold px-3 py-1.5";

  return (
    <Section title="Stock and cash report" accent="amber">
      <div className="flex flex-wrap gap-2 mb-3 items-center text-ink dark:text-paper">
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={input} />
        <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
        <button onClick={load} className={button}>Run report</button>
        {data && <button onClick={download} className={button}>Download CSV</button>}
      </div>
      {error && <p className="text-danger text-sm">{error}</p>}
      {data && (
        <div className="text-sm text-ink dark:text-paper">
          <p className="mb-2 font-semibold">
            Expected cash: KES {data.cash.total.toLocaleString()} (M-Pesa {data.cash.mpesa.toLocaleString()}, card {data.cash.card.toLocaleString()})
          </p>
          {incomplete && <p className="text-danger mb-2">Restocks were not recorded for all of this period, so opening and balance figures may be wrong.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr>{COLS.map(([k, label]) => <th key={k} className="p-1 first:text-left">{label}</th>)}</tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={i} className="border-t border-ink/10">
                    {COLS.map(([k]) => <td key={k} className="p-1 first:text-left">{r[k] ?? "–"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Section>
  );
}
