"use client";

import type { ReactNode } from "react";
import type { WorkMode } from "@/types/domain";

export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 outline-none focus:border-indigo-500";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
        {label}
        {hint && <span className="font-normal text-slate-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function WorkModePicker({ value, onChange, testId }: { value: WorkMode; onChange: (m: WorkMode) => void; testId: string }) {
  const modes: WorkMode[] = ["Remote", "Hybrid", "On-site"];
  return (
    <div className="grid grid-cols-3 gap-2" data-testid={testId}>
      {modes.map((m) => (
        <button
          key={m}
          type="button"
          data-testid={`${testId}-${m.toLowerCase()}`}
          onClick={() => onChange(m)}
          className={`rounded-xl border py-2 text-sm font-semibold transition ${
            value === m ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          {m}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Comma-separated list helper. */
export const splitList = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
