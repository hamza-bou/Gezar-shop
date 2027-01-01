import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../lib/api";
import type { StockRow } from "../types/admin";
import { PageHeader } from "../components/ui/PageHeader";
import { Table } from "../components/ui/Table";
import {
  FormCard,
  FormFeedback,
  FormField,
  formControlClassName,
  primaryButtonClassName,
} from "../components/ui/FormControls";

export function StockPage() {
  const [stock, setStock] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [onHandDelta, setOnHandDelta] = useState("0");
  const [reservedDelta, setReservedDelta] = useState("0");
  const [reason, setReason] = useState("");

  async function load(showLoading = false) {
    if (showLoading) setLoading(true);
    try {
      const payload = await apiRequest<{ stock: StockRow[] }>("/api/admin/manage/stock");
      setStock(payload.stock);
      setError("");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load stock.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function adjust(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await apiRequest(`/api/admin/manage/stock/${selectedId}/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onHandDeltaKg: onHandDelta, reservedDeltaKg: reservedDelta, reason }),
      });
      setOnHandDelta("0");
      setReservedDelta("0");
      setReason("");
      setNotice("Stock adjustment applied and recorded.");
      await load(true);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to adjust stock.");
    } finally {
      setSaving(false);
    }
  }

  const totalAvailable = stock.reduce(
    (total, row) => total + Number(row.inventory?.availableKg ?? 0),
    0,
  );
  const lowStockCount = stock.filter(
    (row) => row.isActive && Number(row.inventory?.availableKg ?? 0) <= 2,
  ).length;
  const hasAdjustment = Number(onHandDelta) !== 0 || Number(reservedDelta) !== 0;

  return (
    <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
      <PageHeader title="Inventory" eyebrow="Stock control" />
      {error && <FormFeedback kind="error">{error}</FormFeedback>}
      {notice && <FormFeedback kind="success">{notice}</FormFeedback>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Available stock</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-950 dark:text-white">
            {new Intl.NumberFormat("en-MA", { maximumFractionDigits: 1 }).format(totalAvailable)} kg
          </p>
          <p className="mt-1 text-[11px] text-slate-500">After reserved quantities</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Low stock variations</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-950 dark:text-white">{lowStockCount}</p>
          <p className="mt-1 text-[11px] text-slate-500">Active variations with 2 kg or less available</p>
        </article>
      </div>
      <FormCard
        className="mb-5"
        description="Record an inventory change with a reason. Negative values reduce stock; reserved quantities must remain within on-hand stock."
        title="Adjust inventory"
      >
        <form className="grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr_1.5fr_auto] lg:items-end" onSubmit={adjust}>
          <FormField label="Product variation">
            <select
              aria-label="Variation"
              className={formControlClassName}
              onChange={(event) => setSelectedId(event.target.value)}
              required
              value={selectedId}
            >
              <option value="">Select variation</option>
              {stock.map((row) => (
                <option key={row.id} value={row.id}>{row.product.name} — {row.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="On-hand change (kg)" hint="Use + to add or − to remove.">
            <input
              aria-label="On-hand change"
              className={formControlClassName}
              onChange={(event) => setOnHandDelta(event.target.value)}
              required
              step="0.001"
              type="number"
              value={onHandDelta}
            />
          </FormField>
          <FormField label="Reserved change (kg)" hint="Adjust reserved quantities.">
            <input
              aria-label="Reserved change"
              className={formControlClassName}
              onChange={(event) => setReservedDelta(event.target.value)}
              required
              step="0.001"
              type="number"
              value={reservedDelta}
            />
          </FormField>
          <FormField label="Reason" hint="Saved to the stock movement history.">
            <input
              aria-label="Stock reason"
              className={formControlClassName}
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. New supplier delivery"
              required
              value={reason}
            />
          </FormField>
          <button className={primaryButtonClassName} disabled={saving || !hasAdjustment} type="submit">
            {saving ? "Applying..." : "Apply adjustment"}
          </button>
        </form>
      </FormCard>
      {loading ? (
        <p role="status" className="text-sm text-slate-500">Loading stock...</p>
      ) : (
        <Table
          columns={[
            { key: "item", label: "Item" },
            { key: "onHand", label: "On hand" },
            { key: "reserved", label: "Reserved" },
            { key: "available", label: "Available" },
          ]}
          rows={stock.map((row) => ({
            item: <strong className="text-slate-900 dark:text-white">{row.product.name} — {row.name}</strong>,
            onHand: <span className="text-slate-600">{row.inventory?.onHandKg ?? "—"} kg</span>,
            reserved: <span className="text-slate-600">{row.inventory?.reservedKg ?? "—"} kg</span>,
            available: <strong className="text-blue-600">{row.inventory?.availableKg ?? "—"} kg</strong>,
          }))}
          emptyText="No inventory records yet."
        />
      )}
    </main>
  );
}
