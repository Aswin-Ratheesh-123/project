"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HardHat, Loader2, AlertCircle, UserCheck } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Customer Demo",
    name: "Arjun Nair",
    email: "customer@workmate.in",
    role: "customer",
    desc: "Browse, book nearby JCB/workers, rate & file complaints",
  },
  {
    label: "Service Provider Demo",
    name: "Raghavendra Earthmovers",
    email: "provider@workmate.in",
    role: "provider",
    desc: "Manage fleet, charges, availability & accept/complete bookings",
  },
  {
    label: "Admin Demo",
    name: "WorkMate Admin",
    email: "admin@workmate.in",
    role: "admin",
    desc: "Verify providers, manage categories, bookings & Complaint Box",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      const role = data.user?.role;
      const dest =
        role === "admin"
          ? "/dashboard/admin"
          : role === "provider"
          ? "/dashboard/provider"
          : "/dashboard/customer";
      router.push(dest);
      router.refresh();
    } catch {
      setError("Network error during sign in.");
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Login Form */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <HardHat className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Sign in to WorkMate
              </h1>
              <p className="text-xs text-slate-500">
                Access your Customer, Service Provider, or Admin dashboard
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In
            </button>
          </form>

          <p className="text-center text-sm text-slate-600">
            New to WorkMate?{" "}
            <Link
              href="/register"
              className="font-bold text-amber-700 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        {/* Instant Demo Access */}
        <div className="lg:col-span-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-amber-700" />
            <h2 className="text-lg font-bold text-slate-900">
              One-Click Demo Role Access
            </h2>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Test all three WorkMate modules instantly using our pre-seeded Neon
            PostgreSQL accounts (password:{" "}
            <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">
              workmate123
            </code>
            ).
          </p>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.email}
                className="rounded-xl border border-amber-200/80 bg-white p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    {acc.label}
                  </span>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {acc.name}
                  </p>
                  <p className="text-xs text-slate-500">{acc.desc}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {acc.email}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("workmate123");
                    submitLogin(acc.email, "workmate123");
                  }}
                  className="shrink-0 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
                >
                  Sign In
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
