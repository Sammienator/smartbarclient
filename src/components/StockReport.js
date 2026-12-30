import { useEffect, useState } from "react";
import api from "../lib/api";
import Section from "./Section";

const HEAD = ["Date and time", "Type", "In", "Out", "Balance", "Note"];
const when = (d) => new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" });
const cells = (l) => [when(l.at), l.type, l.change > 0 ? l.change : "", l.change < 0 ? -l.change : "", l.balance ?? "–", l.note];

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto mb-4">
      <table className="w-full text-left">
        <thead>
          <tr>{head.map((h) => <th key={h} className="p-1">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-ink/10">
              {r.map((v, j) => <td key={j} className="p-1">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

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
    const lines = [["Item", ...HEAD]];
    for (const item of data.items) {
      lines.push([item.name, "", "Balance brought forward", "", "", item.forward ?? "", ""]);
      item.lines.forEach((l) => lines.push([item.name, ...cells(l)]));
    }
    lines.push([], ["Current stock", "Quantity", "Price (KES)", "Value (KES)"]);
    data.current.forEach((r) => lines.push([r.name, r.qty, r.price, r.value]));
    lines.push(["Total", data.totals.qty, "", data.totals.value]);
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
          {data.items.length === 0 && <p className="mb-4">No stock activity in this period.</p>}
          {data.items.map((item, i) => (
            <div key={i}>
              <h3 className="font-bold">{item.name}</h3>
              <Table head={HEAD} rows={[["", "Balance brought forward", "", "", item.forward ?? "–", ""], ...item.lines.map(cells)]} />
            </div>
          ))}
          <h3 className="font-bold text-base">Current stock (now)</h3>
          <Table
            head={["Item", "Quantity", "Price (KES)", "Value (KES)"]}
            rows={[
              ...data.current.map((r) => [r.name, r.qty, r.price.toLocaleString(), r.value.toLocaleString()]),
              [<b>Total</b>, <b>{data.totals.qty}</b>, "", <b>{data.totals.value.toLocaleString()}</b>],
            ]}
          />
        </div>
      )}
    </Section>
  );
}
