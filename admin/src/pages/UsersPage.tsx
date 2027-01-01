import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { apiRequest } from "../lib/api";
import type { AdminUserRow } from "../types/admin";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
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

export function UsersPage({ mode }: { mode: "list" | "add" }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function load(showLoading = false) {
    if (showLoading) setLoading(true);
    try {
      const payload = await apiRequest<{ users: AdminUserRow[] }>("/api/admin/manage/users");
      setUsers(payload.users);
      setError("");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load clients.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function createClient(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await apiRequest("/api/admin/manage/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      setEmail("");
      setPassword("");
      setNotice("Client account created successfully.");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to create client.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleUser(user: AdminUserRow) {
    setError("");
    try {
      await apiRequest(`/api/admin/manage/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      await load(true);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update client status.");
    }
  }

  const isAdding = mode === "add";
  return (
    <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
      <PageHeader
        title="Clients"
        eyebrow={isAdding ? "Customer accounts" : "Customer management"}
        action={
          isAdding
            ? <Link className={secondaryButtonClassName} to="/clients/list">Back to clients</Link>
            : <Link className={primaryButtonClassName} to="/clients/add">+ Add client</Link>
        }
      />
      {error && <FormFeedback kind="error">{error}</FormFeedback>}
      {notice && <FormFeedback kind="success">{notice}</FormFeedback>}
      {isAdding ? (
        <FormCard
          className="max-w-3xl"
          description="Create a customer account for assisted orders or account support. Credentials are stored securely."
          title="New client account"
        >
          <form className="grid gap-5" onSubmit={createClient}>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Email address" hint="This will be the client's sign-in email.">
                <input
                  autoComplete="email"
                  className={formControlClassName}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  required
                  type="email"
                  value={email}
                />
              </FormField>
              <FormField label="Temporary password" hint="Use 12 to 72 characters. Share it with the customer securely.">
                <input
                  autoComplete="new-password"
                  className={formControlClassName}
                  maxLength={72}
                  minLength={12}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </FormField>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 dark:border-blue-900/50 dark:bg-blue-950/25">
              <p className="text-xs leading-5 text-blue-800 dark:text-blue-200">
                New accounts are created with the customer role and can be deactivated later from the client list.
              </p>
            </div>
            <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row">
              <Link className={secondaryButtonClassName} to="/clients/list">Cancel</Link>
              <button className={primaryButtonClassName} disabled={saving} type="submit">
                {saving ? "Creating account..." : "Create client"}
              </button>
            </div>
          </form>
        </FormCard>
      ) : loading ? (
        <p role="status" className="text-sm text-slate-500">Loading clients...</p>
      ) : (
        <Table
          columns={[
            { key: "client", label: "Client" },
            { key: "role", label: "Role" },
            { key: "status", label: "Status" },
            { key: "actions", label: "Actions", className: "text-right" },
          ]}
          rows={users.map((user) => ({
            client: (
              <div>
                <strong className="text-slate-900 dark:text-white">{user.email}</strong>
                <p className="mt-1 text-[11px] text-slate-400">{user.id.slice(0, 8)}</p>
              </div>
            ),
            role: <span className="text-xs capitalize text-slate-500">{user.role}</span>,
            status: <StatusBadge active={user.isActive} />,
            actions: (
              <div className="flex justify-end">
                <button
                  className={secondaryButtonClassName}
                  onClick={() => void toggleUser(user)}
                  type="button"
                >
                  {user.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            ),
          }))}
          emptyText="No clients yet."
        />
      )}
    </main>
  );
}
