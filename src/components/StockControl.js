import { useState } from "react";
import api from "../lib/api";
import Section from "./Section";

const ACTIONS = {
  restock: { label: "Restock", hint: "New delivery", sign: 1, done: "Add stock" },
  customer_return: { label: "Customer return", hint: "Back on the shelf", sign: 1, done: "Record return" },
  breakage: { label: "Breakage", hint: "Broken or spoiled", sign: -1, done: "Record breakage" },
  supplier_return: { label: "Supplier return", hint: "Sent back", sign: -1, done: "Record return" },
  count: { label: "Stock count", hint: "Set what is there", sign: 0, done: "Save count" },
};
const box = "rounded-xl border-2 border-ink/20 dark:border-ink-line bg-white dark:bg-ink-soft px-3 py-2";

export default function StockControl({ items, onChanged }) {
  const [id, setId] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("restock");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const item = items.find((i) => i._id === id);
  const action = ACTIONS[type];
  const n = Number(qty);
  const next = !item || qty === "" ? null : action.sign === 0 ? n : item.stockQty + action.sign * n;
  const needsReason = type !== "restock";
  const ready = next !== null && Number.isInteger(n) && next >= 0 && (action.sign === 0 || n > 0) && (!needsReason || reason.trim());

  async function save() {
    setSaving(true);
    try {
      const res =
        type === "restock"
          ? await api.patch(`/menu/${id}/restock`, { addQty: n })
          : await api.patch(`/menu/${id}/adjust`, { type, qty: n, reason });
      setMessage(`Saved. ${res.data.name} now has ${res.data.stockQty} in stock.`);
      setQty("");
      setReason("");
      onChanged();
    } catch (err) {
      setMessage(err.response?.data?.error || "Could not save. Please try again.");
    }
    setSaving(false);
  }

  return (
    <Section title="Stock control" accent="amber">
      <div className="grid md:grid-cols-2 gap-5 text-ink dark:text-paper">
        <div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an item" aria-label="Find an item" className={`${box} w-full mb-2`} />
          <ul className="max-h-80 overflow-y-auto space-y-1">
            {items
              .filter((i) => i.name.toLowerCase().includes(search.toLowerCase()))
              .map((i) => (
                <li key={i._id}>
                  <button
                    onClick={() => { setId(i._id); setQty(""); setReason(""); setMessage(""); }}
                    aria-pressed={id === i._id}
                    className={`w-full flex justify-between items-center gap-3 text-left rounded-xl border-2 px-3 py-2 ${id === i._id ? "border-ink bg-amber text-ink" : "border-ink/10 dark:border-ink-line"}`}
                  >
                    <span className="font-semibold">{i.name}</span>
                    <span className={`shrink-0 text-sm tabular-nums ${i.stockQty <= 5 && id !== i._id ? "text-danger font-bold" : ""}`}>
                      {i.stockQty <= 5 ? `Low: ${i.stockQty}` : i.stockQty}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </div>

        {!item ? (
          <p className="self-center text-center opacity-60">Choose an item to update its stock.</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(ACTIONS).map(([key, a]) => (
                <button
                  key={key}
                  onClick={() => { setType(key); setMessage(""); }}
                  aria-pressed={type === key}
                  className={`text-left rounded-xl border-2 px-3 py-2 ${key === "count" ? "col-span-2" : ""} ${type === key ? "border-ink bg-ink text-paper dark:border-amber" : "border-ink/20 dark:border-ink-line"}`}
                >
                  <span className={`font-bold ${a.sign > 0 ? "text-moss" : a.sign < 0 ? "text-danger" : "text-amber"}`}>{a.sign > 0 ? "+ " : a.sign < 0 ? "− " : "= "}</span>
                  <span className="font-semibold text-sm">{a.label}</span>
                  <span className="block text-xs opacity-60">{a.hint}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setQty(String(Math.max(0, n - 1)))} aria-label="One less" className={`${box} w-12 text-xl`}>−</button>
              <input type="number" min="0" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Quantity" aria-label="Quantity" className={`${box} flex-1 min-w-0 text-center text-xl font-bold`} />
              <button onClick={() => setQty(String(n + 1))} aria-label="One more" className={`${box} w-12 text-xl`}>+</button>
            </div>
            {needsReason && (
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" aria-label="Reason" className={`${box} w-full`} />
            )}
            <div className="flex justify-between rounded-xl border-2 border-dashed border-ink/30 dark:border-ink-line px-4 py-3">
              <span>Now <b className="text-xl tabular-nums">{item.stockQty}</b></span>
              <span>After saving <b className={`text-xl tabular-nums ${next < 0 ? "text-danger" : ""}`}>{next ?? "–"}</b></span>
            </div>
            <button onClick={save} disabled={!ready || saving} className="w-full rounded-xl border-2 border-ink bg-amber text-ink font-bold py-3 disabled:opacity-40">
              {saving ? "Saving…" : action.done}
            </button>
            {message && <p role="status" className="text-sm font-semibold">{message}</p>}
          </div>
        )}
      </div>
    </Section>
  );
}
