import { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import type { AdminUser } from "../../types/admin";
import { apiRequest } from "../../lib/api";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${
    isActive
      ? "bg-blue-600 text-white shadow-lg shadow-blue-950/20"
      : "text-slate-300 hover:bg-slate-800 hover:text-white"
  }`;

function Section({
  label,
  icon,
  open,
  setOpen,
  links,
}: {
  label: string;
  icon: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  links: Array<{ to: string; label: string }>;
}) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
      >
        <span className="flex items-center gap-3">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-slate-800 text-[10px] font-black">
            {icon}
          </span>
          {label}
        </span>
        <span className="text-slate-500">{open ? "⌄" : "›"}</span>
      </button>
      {open && (
        <div className="ml-4 mt-1 grid border-l border-slate-800 pl-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-xs font-semibold ${
                  isActive
                    ? "bg-blue-500/15 text-blue-300"
                    : "text-slate-400 hover:text-white"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminSidebar({
  user,
  onLoggedOut,
}: {
  user: AdminUser;
  onLoggedOut: () => void;
}) {
  const navigate = useNavigate();
  const [productsOpen, setProductsOpen] = useState(true);
  const [categoriesOpen, setCategoriesOpen] = useState(true);
  const [ordersOpen, setOrdersOpen] = useState(true);
  const [clientsOpen, setClientsOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("gezar-admin-theme") === "dark",
  );

  function toggleTheme() {
    setDarkMode((current) => {
      const next = !current;
      localStorage.setItem("gezar-admin-theme", next ? "dark" : "light");
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }

  async function logout() {
    await apiRequest("/api/auth/logout", { method: "POST" });
    onLoggedOut();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="flex h-screen flex-col border-r border-slate-800 bg-[#111827] px-4 py-5 text-white">
      <div className="mb-6 flex items-center gap-3 border-b border-slate-800 pb-5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-lg font-black shadow-lg shadow-blue-950/30">
          G
        </div>
        <div>
          <p className="text-sm font-black tracking-[0.16em]">GEZAR</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Admin console
          </p>
        </div>
      </div>

      <nav className="grid gap-1" aria-label="Admin navigation">
        <NavLink className={navLinkClass} to="/dashboard">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-slate-800 text-[10px]">D</span>
          Dashboard
        </NavLink>
        <Section
          label="Products"
          icon="P"
          open={productsOpen}
          setOpen={setProductsOpen}
          links={[
            { to: "/products/list", label: "Product list" },
            { to: "/products/add", label: "Add product" },
          ]}
        />
        <Section
          label="Categories"
          icon="C"
          open={categoriesOpen}
          setOpen={setCategoriesOpen}
          links={[
            { to: "/categories/list", label: "Category list" },
            { to: "/categories/add", label: "Add category" },
          ]}
        />
        <Section
          label="Orders"
          icon="O"
          open={ordersOpen}
          setOpen={setOrdersOpen}
          links={[
            { to: "/orders/list", label: "Order list" },
            { to: "/orders/add", label: "Add order" },
          ]}
        />
        <Section
          label="Clients"
          icon="L"
          open={clientsOpen}
          setOpen={setClientsOpen}
          links={[
            { to: "/clients/list", label: "Client list" },
            { to: "/clients/add", label: "Add client" },
          ]}
        />
        <NavLink className={navLinkClass} to="/stock">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-slate-800 text-[10px]">I</span>
          Inventory
        </NavLink>
      </nav>

      <div className="mt-auto grid gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex min-h-10 items-center gap-3 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300"
        >
          <span>{darkMode ? "☀" : "◐"}</span>
          {darkMode ? "Light mode" : "Dark mode"}
        </button>
        <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-center gap-2 border-t border-slate-800 pt-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-blue-600 text-xs font-black">
            {user.email.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold">{user.email}</p>
            <p className="text-[10px] text-slate-500">Administrator</p>
          </div>
          <button
            type="button"
            title="Sign out"
            onClick={() => void logout()}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400"
          >
            ↗
          </button>
        </div>
      </div>
    </aside>
  );
}
