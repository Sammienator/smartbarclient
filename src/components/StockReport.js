import { useEffect, useState } from "react";
import api from "../lib/api";
import Section from "./Section";

const HEAD = ["Date and time", "Type", "In", "Out", "Balance", "Note"];
const when = (d) => new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Nairobi", dateStyle: "medium", timeStyle: "short" });
const cells = (l) => [when(l.at), l.type, l.change > 0 ? l.change : "", l.change < 0 ? -l.change : "", l.balance ?? "–", l.note];

const sum = (lines, sign) => lines.reduce((t, l) => t + (l.change * sign > 0 ? l.change * sign : 0), 0);
const money = (n) => `KES ${(n || 0).toLocaleString()}`;
const card = "rounded-2xl border-3 border-ink dark:border-ink-line bg-white dark:bg-ink-soft shadow-pop";
const tone = (type) =>
  /Restock|New|Customer|added/.test(type) ? "bg-moss/20 text-moss-deep"
  : /Breakage|supplier/.test(type) ? "bg-danger/10 text-danger"
  : type === "Sale" ? "bg-amber/20 text-amber-deep" : "bg-ink/10 text-ink dark:text-paper";

function Figure({ label, value, className = "" }) {
  return (
    <div className="min-w-[3.5rem]">
      <p className={`font-display font-bold text-2xl tabular-nums ${className}`}>{value}</p>
      <p className="text-xs opacity-60">{label}</p>
    </div>
  );
}

// One item: the sum (brought forward + in - out = balance), then the dated lines on request.
function ItemCard({ item }) {
  const [open, setOpen] = useState(false);
  const last = item.lines[item.lines.length - 1];
  return (
    <div className={card}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full text-left p-4">
        <div className="flex justify-between gap-3 mb-2">
          <h3 className="font-display font-bold text-lg">{item.name}</h3>
          <span className="text-sm underline shrink-0">{open ? "Hide history" : "Show history"}</span>
        </div>
        <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
          <Figure label="Brought forward" value={item.forward ?? "–"} />
          <Figure label="Came in" value={`+${sum(item.lines, 1)}`} className="text-moss-deep" />
          <Figure label="Went out" value={`−${sum(item.lines, -1)}`} className="text-danger" />
          <div className="ml-auto text-right">
            <Figure label="Balance" value={last.balance ?? "–"} />
          </div>
        </div>
      </button>
      {open && (
        <ol className="border-t-2 border-dashed border-ink/20 dark:border-ink-line px-4">
          {item.lines.map((l, i) => (
            <li key={i} className="flex items-center gap-3 py-2 border-b border-ink/10 last:border-0">
              <div className="flex-1">
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tone(l.type)}`}>{l.type}</span>
                <p className="text-xs opacity-60 mt-1">{when(l.at)}{l.note && `, ${l.note}`}</p>
              </div>
              <span className="font-bold tabular-nums">{l.change > 0 ? `+${l.change}` : `−${-l.change}`}</span>
              <span className="w-12 text-right tabular-nums opacity-70">{l.balance ?? "–"}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);

export default function StockReport() {
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  function load(from = start, to = end) {
    setError("");
    setData(null);
    api
      .get("/admin/stock-report", { params: { start: from, end: to } })
      .then((res) => setData(res.data))
      .catch((e) => setError(e.response?.data?.error || "Could not load the stock report."));
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  function preset(days) {
    const from = new Date(Date.now() + 3 * 3600000 - (days - 1) * 86400000).toISOString().slice(0, 10);
    setStart(from);
    setEnd(today());
    load(from, today());
  }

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
  const input = "rounded-lg border-2 border-ink/20 dark:border-ink-line bg-white dark:bg-ink-soft px-3 py-2";
  const button = "rounded-lg border-2 border-ink px-3 py-2 text-sm font-semibold";
  const shown = data?.items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase())) || [];
  const top = Math.max(1, ...(data?.current.map((r) => r.value) || []));

  return (
    <Section title="Stock and cash report" accent="amber">
      <div className="space-y-4 text-ink dark:text-paper">
        <div className="flex flex-wrap gap-2 items-center">
          {[["Today", 1], ["Last 7 days", 7], ["Last 30 days", 30]].map(([label, days]) => (
            <button key={days} onClick={() => preset(days)} className={button}>{label}</button>
          ))}
          <input type="date" aria-label="Start date" value={start} onChange={(e) => setStart(e.target.value)} className={input} />
          <input type="date" aria-label="End date" value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
          <button onClick={() => load()} className={`${button} bg-amber text-ink`}>Run report</button>
          {data && <button onClick={download} className={button}>Download CSV</button>}
        </div>
        {error && <p className="text-danger">{error}</p>}
        {!data && !error && <p>Loading report…</p>}
        {data && (
          <>
            <div className="rounded-2xl bg-ink text-paper border-3 border-ink p-5 flex flex-wrap gap-x-10 gap-y-3">
              <Figure label="Expected cash" value={money(data.cash.total)} className="text-amber" />
              <Figure label="M-Pesa" value={money(data.cash.mpesa)} />
              <Figure label="Card" value={money(data.cash.card)} />
              <Figure label="Stock value now" value={money(data.totals.value)} />
            </div>
            {incomplete && <p className="text-danger text-sm">Restocks were not recorded for all of this period, so balances may be wrong.</p>}

            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an item" aria-label="Find an item" className={`${input} w-full`} />
            {shown.length === 0 && <p>No stock activity found. Try another date range or item name.</p>}
            {shown.map((item) => <ItemCard key={item.name} item={item} />)}

            <div className={`${card} p-4`}>
              <h3 className="font-display font-bold text-lg mb-3">In stock now</h3>
              {data.current.map((r) => (
                <div key={r.name} className="mb-3">
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{r.name} <span className="opacity-60">({r.qty} at {money(r.price)})</span></span>
                    <span className="font-bold tabular-nums">{money(r.value)}</span>
                  </div>
                  <div className="h-2 mt-1 rounded-full bg-ink/10 dark:bg-paper/10">
                    <div className="h-2 rounded-full bg-amber" style={{ width: `${(r.value / top) * 100}%` }} />
                  </div>
                </div>
              ))}
              <p className="flex justify-between border-t-3 border-ink dark:border-ink-line pt-3 font-display font-bold text-lg">
                <span>Total, {data.totals.qty} units</span>
                <span>{money(data.totals.value)}</span>
              </p>
            </div>
          </>
        )}
      </div>
    </Section>
  );
}
