import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router";
import { AdminSidebar } from "./components/layout/AdminSidebar";
import { isRecord } from "./lib/api";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { CatalogPage } from "./pages/CatalogPage";
import { UsersPage } from "./pages/UsersPage";
import { OrdersPage } from "./pages/OrdersPage";
import { StockPage } from "./pages/StockPage";
import type { AdminUser } from "./types/admin";

async function fetchAdminSession(): Promise<AdminUser | null> {
  const response = await fetch("/api/admin/session", { credentials: "include" });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error("Unable to check the admin session.");
  const payload: unknown = await response.json();
  if (
    isRecord(payload) &&
    isRecord(payload.user) &&
    typeof payload.user.id === "string" &&
    typeof payload.user.email === "string" &&
    payload.user.role === "admin"
  ) {
    return {
      id: payload.user.id,
      email: payload.user.email,
      role: "admin",
    };
  }
  return null;
}

function AdminLayout({
  user,
  onLoggedOut,
}: {
  user: AdminUser;
  onLoggedOut: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:grid md:grid-cols-[250px_minmax(0,1fr)] dark:bg-slate-950 dark:text-slate-100">
      <div className="hidden md:block">
        <div className="sticky top-0">
          <AdminSidebar user={user} onLoggedOut={onLoggedOut} />
        </div>
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full w-[250px]">
            <AdminSidebar
              user={user}
              onLoggedOut={onLoggedOut}
            />
          </div>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center border-b border-slate-200 bg-white px-4 md:hidden dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            ☰
          </button>
        </header>
        <Routes>
          <Route path="/" element={<Navigate replace to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/catalog" element={<Navigate replace to="/categories/list" />} />
          <Route path="/categories" element={<Navigate replace to="/categories/list" />} />
          <Route path="/categories/list" element={<CatalogPage mode="categories-list" />} />
          <Route path="/categories/add" element={<CatalogPage mode="categories-add" />} />
          <Route path="/products" element={<Navigate replace to="/products/list" />} />
          <Route path="/products/list" element={<CatalogPage mode="products-list" />} />
          <Route path="/products/add" element={<CatalogPage mode="products-add" />} />
          <Route path="/clients" element={<Navigate replace to="/clients/list" />} />
          <Route path="/users" element={<Navigate replace to="/clients/list" />} />
          <Route path="/clients/list" element={<UsersPage mode="list" />} />
          <Route path="/clients/add" element={<UsersPage mode="add" />} />
          <Route path="/orders" element={<Navigate replace to="/orders/list" />} />
          <Route path="/orders/list" element={<OrdersPage mode="list" />} />
          <Route path="/orders/add" element={<OrdersPage mode="add" />} />
          <Route path="/orders/:orderId" element={<OrdersPage mode="detail" />} />
          <Route path="/stock" element={<StockPage />} />
          <Route path="*" element={<Navigate replace to="/dashboard" />} />
        </Routes>
      </div>
    </div>
  );
}

function AppRoutes({
  user,
  onAuthenticated,
  onLoggedOut,
}: {
  user: AdminUser | null;
  onAuthenticated: (user: AdminUser) => void;
  onLoggedOut: () => void;
}) {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate replace to="/dashboard" />
          ) : (
            <LoginPage onAuthenticated={onAuthenticated} />
          )
        }
      />
      <Route
        path="/*"
        element={
          user ? (
            <AdminLayout user={user} onLoggedOut={onLoggedOut} />
          ) : (
            <Navigate replace to="/login" />
          )
        }
      />
    </Routes>
  );
}

export default function App() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      localStorage.getItem("gezar-admin-theme") === "dark",
    );
    let active = true;
    void fetchAdminSession()
      .then((sessionUser) => {
        if (active) setUser(sessionUser);
      })
      .catch((caughtError) => {
        if (active) {
          setError(caughtError instanceof Error ? caughtError.message : "Unable to check session.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      {loading ? (
        <main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500" role="status">
          Checking your admin session...
        </main>
      ) : error ? (
        <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-center">
          <div>
            <p className="mb-4 text-sm font-semibold text-rose-600" role="alert">{error}</p>
            <a className="text-sm font-bold text-blue-600" href="/login">Return to sign in</a>
          </div>
        </main>
      ) : (
        <AppRoutes
          user={user}
          onAuthenticated={setUser}
          onLoggedOut={() => setUser(null)}
        />
      )}
    </BrowserRouter>
  );
}
