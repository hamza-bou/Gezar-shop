import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { apiRequest } from "../lib/api";
import type { Order, StockRow } from "../types/admin";
import { PageHeader } from "../components/ui/PageHeader";
import { Table } from "../components/ui/Table";
import {
  FormCard,
  FormFeedback,
  FormField,
  formControlClassName,
  primaryButtonClassName,
} from "../components/ui/FormControls";

const secondaryButtonClassName =
  "inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";

export function OrdersPage({ mode }: { mode: "list" | "add" | "detail" }) {
  const { orderId } = useParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [stock, setStock] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [variantId, setVariantId] = useState("");
  const [quantityKg, setQuantityKg] = useState("1");

  async function load(showLoading = false) {
    if (showLoading) setLoading(true);
    try {
      const payload = await apiRequest<{ orders: Order[] }>("/api/admin/manage/orders");
      setOrders(payload.orders);
      setError("");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }

  async function loadOrder(id: string) {
    try {
      const payload = await apiRequest<{ order: Order }>(`/api/admin/manage/orders/${id}`);
      setSelectedOrder(payload.order);
      setError("");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load order details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (mode === "list") {
      void load();
    } else if (mode === "detail" && orderId) {
      void loadOrder(orderId);
    } else if (mode === "add") {
      void apiRequest<{ stock: StockRow[] }>("/api/admin/manage/stock")
        .then((payload) => setStock(payload.stock))
        .catch((caughtError) =>
          setError(caughtError instanceof Error ? caughtError.message : "Unable to load stock."),
        );
    }
  }, [mode, orderId]);

  async function createOrder(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await apiRequest("/api/admin/manage/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ productVariantId: variantId, quantityKg: Number(quantityKg) }],
        }),
      });
      setVariantId("");
      setQuantityKg("1");
      setNotice("Order created successfully and its stock has been reserved.");
      await load(true);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to create order.");
    } finally {
      setSaving(false);
    }
  }

  async function transition(order: Order, status: Order["status"]) {
    setError("");
    try {
      await apiRequest(`/api/admin/manage/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (mode === "detail" && orderId) {
        setNotice("Order status updated.");
        await loadOrder(orderId);
      } else {
        await load(true);
      }
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update order.");
    }
  }

  function nextStatuses(status: Order["status"]): Order["status"][] {
    if (status === "NEW") return ["PREPARED"];
    if (status === "PREPARED") return ["OUT_FOR_DELIVERY", "CANCELLED"];
    if (status === "OUT_FOR_DELIVERY") return ["DELIVERED"];
    return [];
  }

  const isAdding = mode === "add";
  const isDetail = mode === "detail";
  const availableItems = stock.filter(
    (row) => row.isActive && row.product.isActive && Number(row.inventory?.availableKg ?? 0) >= 1,
  );
  const selectedStock = stock.find((row) => row.id === variantId);

  return (
    <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
      <PageHeader
        title={
          isDetail && orderId
            ? `Order #${orderId.slice(0, 8).toUpperCase()}`
            : "Orders"
        }
        eyebrow={isAdding ? "Order management" : isDetail ? "Order management" : "Fulfillment"}
        action={
          isAdding || isDetail
            ? <Link className={secondaryButtonClassName} to="/orders/list">Back to orders</Link>
            : <Link className={primaryButtonClassName} to="/orders/add">+ Create order</Link>
        }
      />
      {error && <FormFeedback kind="error">{error}</FormFeedback>}
      {notice && <FormFeedback kind="success">{notice}</FormFeedback>}
      {isDetail ? (
        loading ? (
          <p role="status" className="text-sm text-slate-500">Loading order details...</p>
        ) : selectedOrder ? (
          <>
            <section className="mb-4 grid gap-3 sm:grid-cols-3">
              <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Order status</p>
                <p className="mt-2 text-sm font-bold text-slate-950 dark:text-white">
                  {selectedOrder.status.toLowerCase().replaceAll("_", " ")}
                </p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Placed</p>
                <p className="mt-2 text-sm font-bold text-slate-950 dark:text-white">
                  {Number.isNaN(Date.parse(selectedOrder.createdAt))
                    ? "—"
                    : new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Order total</p>
                <p className="mt-2 text-sm font-bold text-slate-950 dark:text-white">
                  {selectedOrder.totalAmount} {selectedOrder.currencyCode}
                </p>
              </article>
            </section>
            <div className="mb-4 flex flex-wrap justify-end gap-2">
              {nextStatuses(selectedOrder.status).map((status) => (
                <button
                  key={status}
                  className={secondaryButtonClassName}
                  onClick={() => void transition(selectedOrder, status)}
                  type="button"
                >
                  {status === "OUT_FOR_DELIVERY" ? "Send for delivery" : status.toLowerCase().replaceAll("_", " ")}
                </button>
              ))}
            </div>
            <Table
              columns={[
                { key: "product", label: "Product / variation" },
                { key: "quantity", label: "Quantity" },
                { key: "price", label: "Price per kg" },
                { key: "total", label: "Line total", className: "text-right" },
              ]}
              rows={selectedOrder.items.map((item) => ({
                product: (
                  <div>
                    <strong className="text-slate-900 dark:text-white">{item.productNameSnapshot}</strong>
                    <p className="mt-1 text-xs text-slate-500">{item.variantNameSnapshot}</p>
                  </div>
                ),
                quantity: <span>{item.quantityKg} kg</span>,
                price: <span>{item.unitPricePerKg} {selectedOrder.currencyCode}</span>,
                total: <strong>{item.lineTotal} {selectedOrder.currencyCode}</strong>,
              }))}
              emptyText="This order has no items."
            />
          </>
        ) : (
          <p role="status" className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Order not found.
          </p>
        )
      ) : isAdding ? (
        <FormCard
          className="max-w-3xl"
          description="Create an order for an in-stock variation. Available inventory is reserved when the order is placed."
          title="New order"
        >
          <form className="grid gap-5" onSubmit={createOrder}>
            <FormField label="Product variation" hint="Only active variations with at least 1 kg available can be ordered.">
              <select
                className={formControlClassName}
                onChange={(event) => setVariantId(event.target.value)}
                required
                value={variantId}
              >
                <option value="">Choose a variation</option>
                {stock.map((row) => {
                  const available = Number(row.inventory?.availableKg ?? 0);
                  const enabled = row.isActive && row.product.isActive && available >= 1;
                  return (
                    <option disabled={!enabled} key={row.id} value={row.id}>
                      {row.product.name} — {row.name} · {available} kg available{enabled ? "" : " · unavailable"}
                    </option>
                  );
                })}
              </select>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Quantity (kg)" hint="Orders are sold in whole kilograms.">
                <input
                  className={formControlClassName}
                  max={selectedStock ? Math.floor(Number(selectedStock.inventory?.availableKg ?? 0)) : undefined}
                  min="1"
                  onChange={(event) => setQuantityKg(event.target.value)}
                  required
                  step="1"
                  type="number"
                  value={quantityKg}
                />
              </FormField>
              <div className="flex items-end">
                <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Available to reserve</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {selectedStock?.inventory?.availableKg ?? "—"} kg
                  </p>
                </div>
              </div>
            </div>
            {stock.length > 0 && availableItems.length === 0 && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-300">
                There are no active variations with enough available stock to create an order.
              </p>
            )}
            <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row">
              <Link className={secondaryButtonClassName} to="/orders/list">Cancel</Link>
              <button
                className={primaryButtonClassName}
                disabled={saving || availableItems.length === 0}
                type="submit"
              >
                {saving ? "Creating..." : "Create order"}
              </button>
            </div>
          </form>
        </FormCard>
      ) : loading ? (
        <p role="status" className="text-sm text-slate-500">Loading orders...</p>
      ) : (
        <Table
          columns={[
            { key: "order", label: "Order" },
            { key: "status", label: "Status" },
            { key: "items", label: "Items" },
            { key: "total", label: "Total" },
            { key: "actions", label: "Actions", className: "text-right" },
          ]}
          rows={orders.map((order) => ({
            order: <strong className="text-slate-900 dark:text-white">#{order.id.slice(0, 8).toUpperCase()}</strong>,
            status: (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {order.status.replaceAll("_", " ")}
              </span>
            ),
            items: (
              <span className="text-xs text-slate-500">
                {order.items.map((item) => `${item.quantityKg} kg ${item.productNameSnapshot}`).join(", ") || "—"}
              </span>
            ),
            total: <strong className="text-slate-800 dark:text-slate-100">{order.totalAmount} {order.currencyCode}</strong>,
            actions: (
              <div className="flex justify-end gap-2">
                <Link
                  className={secondaryButtonClassName}
                  to={`/orders/${order.id}`}
                >
                  View
                </Link>
                {nextStatuses(order.status).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => void transition(order, status)}
                    className={`h-9 rounded-lg border px-3 text-xs font-bold ${
                      status === "CANCELLED"
                        ? "border-rose-200 text-rose-600"
                        : "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {status === "OUT_FOR_DELIVERY" ? "Send" : status.toLowerCase().replaceAll("_", " ")}
                  </button>
                ))}
              </div>
            ),
          }))}
          emptyText="No orders yet."
        />
      )}
    </main>
  );
}
