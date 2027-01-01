import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { apiRequest, isRecord } from "../lib/api";
import type { AdminUser } from "../types/admin";

export function LoginPage({
  onAuthenticated,
}: {
  onAuthenticated: (user: AdminUser) => void;
}) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const payload = await apiRequest<unknown>("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, context: "admin" }),
      });
      if (
        isRecord(payload) &&
        isRecord(payload.user) &&
        typeof payload.user.id === "string" &&
        typeof payload.user.email === "string" &&
        payload.user.role === "admin"
      ) {
        onAuthenticated({
          id: payload.user.id,
          email: payload.user.email,
          role: "admin",
        });
        navigate("/dashboard", { replace: true });
        return;
      }
      throw new Error("The server returned an invalid session.");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to sign in.");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5 dark:bg-slate-950">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-7">
          <p className="text-[10px] font-black tracking-[0.18em] text-blue-600">GEZAR SHOP</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950 dark:text-white">Admin sign in</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in to manage the Gezar shop.</p>
        </div>
        <form className="grid gap-4" onSubmit={submit}>
          <label className="grid gap-1.5 text-xs font-bold text-slate-600" htmlFor="email">
            Email
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-950"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-slate-600" htmlFor="password">
            Password
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-950"
            />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-rose-600">{error}</p>}
          <button type="submit" className="mt-1 h-11 rounded-lg bg-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-600/20">
            Sign in
          </button>
        </form>
      </section>
    </main>
  );
}
