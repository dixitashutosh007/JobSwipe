"use client";

import { ChevronDown } from "lucide-react";
import type { Job } from "@/types/domain";

export function ActiveJobSelector({
  jobs,
  value,
  onChange,
}: {
  jobs: Job[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">Active job</span>
      <select
        data-testid="active-job-selector"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-2xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm font-semibold text-slate-900 shadow-sm outline-none focus:border-indigo-500"
      >
        {jobs.map((j) => (
          <option key={j.jobId} value={j.jobId}>
            {j.roleTitle} · {j.companyName}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </label>
  );
}
