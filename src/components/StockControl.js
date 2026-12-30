import { useState } from "react";
import api from "../lib/api";
import Section from "./Section";

const ACTIONS = { restock: "Restock (add)", breakage: "Breakage / spoilage", customer_return: "Return from customer", supplier_return: "Return to supplier", count: "Physical count" };

export default function StockControl({ items, onChanged }) {
  const [id, setId] = useState("");
  const [type, setType] = useState("restock");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const item = items.find((i) => i._id === id);

  async function save() {
    if (!item || qty === "" || (type !== "restock" && !reason.trim())) {
      setMessage("Choose an item, enter a quantity and give a reason if asked.");
      return;
    }
    setSaving(true);
    try {
      const res =
        type === "restock"
          ? await api.patch(`/menu/${id}/restock`, { addQty: Number(qty) })
          : await api.patch(`/menu/${id}/adjust`, { type, qty: Number(qty), reason });
      setMessage(`Saved. ${res.data.name}: ${res.data.stockQty} in stock.`);
      setQty("");
      setReason("");
      onChanged();
    } catch (err) {
      setMessage(err.response?.data?.error || "Could not save.");
    }
    setSaving(false);
  }

  const input = "w-full border-2 border-ink/15 dark:border-ink-line dark:bg-ink-soft text-ink dark:text-paper rounded-lg px-3 py-2 text-sm";

  return (
    <Section title="Stock control" accent="amber">
      <div className="space-y-3 max-w-sm">
        <select value={id} onChange={(e) => setId(e.target.value)} className={input}>
          <option value="">Choose an item</option>
          {items.map((i) => (
            <option key={i._id} value={i._id}>{i.name} ({i.stockQty} in stock)</option>
          ))}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
          {Object.entries(ACTIONS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <input type="number" min="0" value={qty} onChange={(e) => setQty(e.target.value)} className={input}
          placeholder={type === "count" ? "Quantity available to sell" : "Quantity"} />
        {type !== "restock" && (
          <input value={reason} onChange={(e) => setReason(e.target.value)} className={input}
            placeholder="Reason or note" />
        )}
        <button onClick={save} disabled={saving} className="rounded-lg bg-amber text-ink border-2 border-ink text-sm font-semibold px-3 py-2">
          {saving ? "Saving…" : "Save"}
        </button>
        {message && <p className="text-sm text-ink dark:text-paper">{message}</p>}
      </div>
    </Section>
  );
}
