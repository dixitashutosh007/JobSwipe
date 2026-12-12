"use client";

import type { ReactNode } from "react";
import { fitmentTone } from "@/lib/matching/fitment";
import type { WorkMode } from "@/types/domain";
import { Building2, Home, MapPin, Shuffle } from "lucide-react";

const GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-emerald-500 to-teal-500",
  "from-rose-500 to-orange-400",
  "from-sky-500 to-indigo-500",
  "from-amber-500 to-rose-500",
  "from-fuchsia-500 to-purple-600",
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

export function Avatar({ name, url, size = 48, className = "" }: { name: string; url?: string; size?: number; className?: string }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (url) {
    // Static export: plain <img>, no next/image optimization.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} style={style} className={`rounded-full object-cover ${className}`} />;
  }
  return (
    <div
      style={style}
      aria-label={name}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ${GRADIENTS[hash(name) % GRADIENTS.length]} ${className}`}
    >
      {initials(name)}
    </div>
  );
}

export function LogoMark({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <div
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-bold text-white shadow-sm ${GRADIENTS[hash(name) % GRADIENTS.length]}`}
    >
      {initials(name)}
    </div>
  );
}

export function FitmentBadge({ score, testId }: { score: number; testId?: string }) {
  const tone = fitmentTone(score);
  const cls =
    tone === "high"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : tone === "mid"
        ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
        : "bg-slate-100 text-slate-600 ring-slate-200";
  return (
    <span data-testid={testId} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${cls}`}>
      {score}% fit
    </span>
  );
}

const MODE_ICON: Record<WorkMode, ReactNode> = {
  Remote: <Home size={12} />,
  Hybrid: <Shuffle size={12} />,
  "On-site": <Building2 size={12} />,
};

export function LocationPill({ city, mode }: { city: string; mode: WorkMode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
      <MapPin size={12} />
      {city || "Anywhere"}
      <span className="text-slate-300">·</span>
      {MODE_ICON[mode]}
      {mode}
    </span>
  );
}

export function SkillChip({ label, highlight = false, core = false }: { label: string; highlight?: boolean; core?: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
        highlight
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : core
            ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
            : "bg-white text-slate-600 ring-slate-200"
      }`}
    >
      {label}
    </span>
  );
}

export function PromptBlock({ prompt, answer }: { prompt: string; answer: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{prompt}</p>
      <p className="mt-1.5 text-[17px] font-semibold leading-snug text-slate-900">{answer || "—"}</p>
    </div>
  );
}

export function EmptyState({ icon, title, body, children }: { icon: ReactNode; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">{icon}</div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{body}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
