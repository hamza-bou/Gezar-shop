import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiRequest } from "../lib/api";
import type { AdminUserRow, Category, Order, Product, StockRow } from "../types/admin";
import { PageHeader } from "../components/ui/PageHeader";
import { FormFeedback } from "../components/ui/FormControls";

const orderStatuses: Array<{ key: Order["status"]; label: string; color: string }> = [
  { key: "NEW", label: "New", color: "bg-blue-500" },
  { key: "PREPARED", label: "Prepared", color: "bg-violet-500" },
  { key: "OUT_FOR_DELIVERY", label: "Out for delivery", color: "bg-amber-500" },
  { key: "DELIVERED", label: "Delivered", color: "bg-emerald-500" },
  { key: "CANCELLED", label: "Cancelled", color: "bg-rose-500" },
];

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function makeLastSevenDays(orders: Order[], now: Date) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return { date, revenue: 0, orders: 0 };
  });
  const dayIndexes = new Map(days.map((day, index) => [dayKey(day.date), index]));

  for (const order of orders) {
    const date = new Date(order.createdAt);
    if (Number.isNaN(date.getTime()) || order.status === "CANCELLED") continue;
    const index = dayIndexes.get(dayKey(date));
    if (index === undefined) continue;
    days[index]!.revenue += Number(order.totalAmount);
    days[index]!.orders += 1;
  }
  return days;
}

function currency(value: number): string {
  return new Intl.NumberFormat("en-MA", {
    maximumFractionDigits: 0,
  }).format(value);
}

function RevenueChart({ days }: { days: ReturnType<typeof makeLastSevenDays> }) {
  const width = 640;
  const height = 250;
  const left = 48;
  const right = 620;
  const top = 22;
  const bottom = 194;
  const peak = Math.max(...days.map((day) => day.revenue), 0);
  const chartMax = peak === 0 ? 1 : peak * 1.15;
  const points = days.map((day, index) => ({
    ...day,
    x: left + (index * (right - left)) / (days.length - 1),
    y: bottom - (day.revenue / chartMax) * (bottom - top),
  }));
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${right} ${bottom} L ${left} ${bottom} Z`;
  const ticks = [0, 1, 2, 3].map((step) => (chartMax * step) / 3);

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
        <span className="h-2 w-2 rounded-full bg-blue-600" />
        Sales revenue <span className="font-normal text-slate-400">(MAD, excluding cancelled orders)</span>
      </div>
      <div className="w-full overflow-hidden">
        <svg
          aria-label="Daily sales revenue for the last seven days"
          className="h-auto w-full"
          role="img"
          viewBox={`0 0 ${width} ${height}`}
        >
          <defs>
            <linearGradient id="sales-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity=".22" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {ticks.map((tick, index) => {
            const y = bottom - (index * (bottom - top)) / 3;
            return (
              <g key={index}>
                <line x1={left} x2={right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 5" />
                <text x={left - 9} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
                  {currency(tick)}
                </text>
              </g>
            );
          })}
          {peak > 0 && <path d={areaPath} fill="url(#sales-area)" />}
          <path
            d={linePath}
            fill="none"
            stroke="#2563eb"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          {points.map((point) => (
            <g key={dayKey(point.date)}>
              <circle cx={point.x} cy={point.y} r="5" fill="#fff" stroke="#2563eb" strokeWidth="3">
                <title>{`${point.date.toLocaleDateString()}: ${currency(point.revenue)} MAD, ${point.orders} orders`}</title>
              </circle>
              <text x={point.x} y={bottom + 25} textAnchor="middle" className="fill-slate-500 text-[10px]">
                {point.date.toLocaleDateString("en", { weekday: "short" })}
              </text>
              <text x={point.x} y={bottom + 40} textAnchor="middle" className="fill-slate-400 text-[9px]">
                {point.date.toLocaleDateString("en", { day: "numeric", month: "short" })}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {peak === 0 && (
        <p className="mt-1 text-center text-xs text-slate-400">
          No completed sales in this period yet.
        </p>
      )}
    </div>
  );
}

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [asOfDate] = useState(() => new Date());
  const [summary, setSummary] = useState({
    products: [] as Product[],
    categories: [] as Category[],
    users: [] as AdminUserRow[],
    orders: [] as Order[],
    stock: [] as StockRow[],
  });

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiRequest<{ products: Product[] }>("/api/admin/manage/catalog"),
      apiRequest<{ categories: Category[] }>("/api/admin/manage/categories"),
      apiRequest<{ users: AdminUserRow[] }>("/api/admin/manage/users"),
      apiRequest<{ orders: Order[] }>("/api/admin/manage/orders"),
      apiRequest<{ stock: StockRow[] }>("/api/admin/manage/stock"),
    ])
      .then(([catalog, categories, users, orders, stock]) => {
        if (!active) return;
        setSummary({
          products: catalog.products,
          categories: categories.categories,
          users: users.users,
          orders: orders.orders,
          stock: stock.stock,
        });
      })
      .catch((caughtError) => {
        if (active) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Unable to load dashboard.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const days = makeLastSevenDays(summary.orders, asOfDate);
  const lastSevenDaysRevenue = days.reduce((total, day) => total + day.revenue, 0);
  const weekOrders = days.reduce((total, day) => total + day.orders, 0);
  const pendingOrders = summary.orders.filter(
    (order) => order.status === "NEW" || order.status === "PREPARED",
  ).length;
  const activeProducts = summary.products.filter((product) => product.isActive).length;
  const availableKg = summary.stock.reduce(
    (total, row) => total + Number(row.inventory?.availableKg ?? 0),
    0,
  );
  const statusTotals = orderStatuses.map((status) => ({
    ...status,
    count: summary.orders.filter((order) => order.status === status.key).length,
  }));
  const statusMax = Math.max(...statusTotals.map((status) => status.count), 1);
  const topProducts = new Map<string, number>();
  for (const order of summary.orders) {
    if (order.status === "CANCELLED") continue;
    for (const item of order.items) {
      topProducts.set(
        item.productNameSnapshot,
        (topProducts.get(item.productNameSnapshot) ?? 0) + item.quantityKg,
      );
    }
  }
  const bestSellers = [...topProducts.entries()]
    .sort((first, second) => second[1] - first[1])
    .slice(0, 4);
  const latestOrders = [...summary.orders]
    .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))
    .slice(0, 5);

  const cards = [
    {
      label: "Revenue · 7 days",
      value: `${currency(lastSevenDaysRevenue)} MAD`,
      note: `${weekOrders} non-cancelled orders`,
      accent: "bg-blue-600",
      icon: "↗",
    },
    {
      label: "Orders to process",
      value: String(pendingOrders),
      note: "New and prepared",
      accent: "bg-amber-500",
      icon: "◷",
    },
    {
      label: "Active products",
      value: String(activeProducts),
      note: `${summary.categories.filter((category) => category.isActive).length} active categories`,
      accent: "bg-emerald-500",
      icon: "◆",
    },
    {
      label: "Available stock",
      value: `${new Intl.NumberFormat("en-MA", { maximumFractionDigits: 1 }).format(availableKg)} kg`,
      note: "Across all variations",
      accent: "bg-violet-500",
      icon: "▤",
    },
  ];

  return (
    <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
      <PageHeader title="Dashboard" eyebrow="Overview" />
      {error && <FormFeedback kind="error">{error}</FormFeedback>}
      {loading ? (
        <p role="status" className="text-sm text-slate-500">Loading dashboard data...</p>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Shop performance">
            {cards.map((card) => (
              <article
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
              >
                <div className="flex items-start justify-between">
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  <span className={`grid h-9 w-9 place-items-center rounded-xl text-sm font-bold text-white ${card.accent}`}>
                    {card.icon}
                  </span>
                </div>
                <p className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                  {card.value}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{card.note}</p>
              </article>
            ))}
          </section>

          <div className="mt-4 grid gap-4 2xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-950 dark:text-white">Sales performance</h2>
                  <p className="mt-1 text-xs text-slate-500">Daily revenue from the last seven days</p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                  {currency(lastSevenDaysRevenue)} MAD
                </span>
              </div>
              <RevenueChart days={days} />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-950 dark:text-white">Order pipeline</h2>
                  <p className="mt-1 text-xs text-slate-500">{summary.orders.length} orders in total</p>
                </div>
                <Link to="/orders/list" className="text-xs font-bold text-blue-600 hover:text-blue-700">View orders</Link>
              </div>
              <div className="mt-5 grid gap-4">
                {statusTotals.map((status) => (
                  <div key={status.key}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-300">{status.label}</span>
                      <strong className="text-slate-800 dark:text-slate-100">{status.count}</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-[width] ${status.color}`}
                        style={{ width: `${(status.count / statusMax) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="mb-3 text-xs font-bold text-slate-700 dark:text-slate-200">Top products by ordered weight</p>
                {bestSellers.length === 0 ? (
                  <p className="text-xs text-slate-400">Product sales will appear here when orders arrive.</p>
                ) : (
                  <div className="grid gap-2.5">
                    {bestSellers.map(([name, kg], index) => (
                      <div key={name} className="flex items-center justify-between gap-3 text-xs">
                        <span className="min-w-0 truncate text-slate-600 dark:text-slate-300">
                          <span className="mr-2 text-slate-400">0{index + 1}</span>{name}
                        </span>
                        <strong className="shrink-0 text-slate-800 dark:text-slate-100">{kg} kg</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-slate-950 dark:text-white">Recent orders</h2>
                <p className="mt-1 text-xs text-slate-500">Latest shop activity</p>
              </div>
              <Link to="/orders/list" className="text-xs font-bold text-blue-600 hover:text-blue-700">View all</Link>
            </div>
            {latestOrders.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">No orders have been placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left">
                  <thead>
                    <tr className="bg-slate-50/80 text-[10px] uppercase tracking-wider text-slate-500 dark:bg-slate-950/40">
                      <th className="px-5 py-3 font-bold">Order</th>
                      <th className="px-5 py-3 font-bold">Date</th>
                      <th className="px-5 py-3 font-bold">Status</th>
                      <th className="px-5 py-3 text-right font-bold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestOrders.map((order) => (
                      <tr key={order.id} className="border-t border-slate-100 text-xs dark:border-slate-800">
                        <td className="px-5 py-3.5 font-bold text-slate-800 dark:text-slate-100">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500">
                          {Number.isNaN(Date.parse(order.createdAt))
                            ? "—"
                            : new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 capitalize text-slate-600 dark:text-slate-300">
                          {order.status.toLowerCase().replaceAll("_", " ")}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-800 dark:text-slate-100">
                          {order.totalAmount} {order.currencyCode}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
