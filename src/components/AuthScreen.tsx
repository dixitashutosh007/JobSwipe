"use client";

import { useState, type FormEvent } from "react";
import { Heart, Loader2 } from "lucide-react";
import { useApp } from "./AppProvider";

/** Shown only in Firebase mode when signed out. Demo mode auto-signs into a seeded persona. */
export function AuthScreen() {
  const { backend } = useApp();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message.replace(/^Firebase:\s*/, "") : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!backend) return;
    void run(() =>
      mode === "signin" ? backend.signInWithEmail(email, password) : backend.signUpWithEmail(email, password, name),
    );
  };

  return (
    <div className="pt-safe pb-safe flex flex-1 flex-col justify-center overflow-y-auto px-7" data-testid="auth-screen">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
          <Heart fill="currentColor" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">JobSwipe</h1>
        <p className="mt-1 text-sm text-slate-500">Swipe right on your next role, or your next hire.</p>
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === "signup" && (
          <input
            data-testid="auth-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-[15px] outline-none focus:border-indigo-500"
          />
        )}
        <input
          data-testid="auth-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="email"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-[15px] outline-none focus:border-indigo-500"
        />
        <input
          data-testid="auth-password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-[15px] outline-none focus:border-indigo-500"
        />
        {error && (
          <p className="text-sm text-rose-600" data-testid="auth-error">
            {error}
          </p>
        )}
        <button
          data-testid="auth-submit"
          disabled={busy}
          className="flex w-full items-center justify-center rounded-2xl bg-indigo-600 py-3.5 font-semibold text-white shadow-md shadow-indigo-200 transition active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? <Loader2 className="animate-spin" size={20} /> : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
        <div className="h-px flex-1 bg-slate-200" />
        or
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <button
        data-testid="auth-google"
        disabled={busy}
        onClick={() => backend && run(() => backend.signInWithGoogle())}
        className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 font-semibold text-slate-800 transition active:scale-[0.98]"
      >
        Continue with Google
      </button>

      <button
        data-testid="auth-toggle-mode"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="mt-6 text-sm font-medium text-indigo-600"
      >
        {mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
    </div>
  );
}
