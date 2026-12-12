"use client";

import { motion } from "framer-motion";
import { Briefcase, UserRound } from "lucide-react";
import type { Persona } from "@/types/domain";

/** 1-tap Persona Switcher: Talent vs Hiring Lead. */
export function PersonaSwitcher({ value, onChange }: { value: Persona; onChange: (p: Persona) => void }) {
  const opts: { id: Persona; label: string; icon: typeof Briefcase }[] = [
    { id: "seeker", label: "Talent", icon: UserRound },
    { id: "recruiter", label: "Hiring Lead", icon: Briefcase },
  ];
  return (
    <div className="relative grid grid-cols-2 rounded-2xl bg-slate-100 p-1" role="tablist" data-testid="persona-switcher">
      {opts.map(({ id, label, icon: Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            data-testid={`persona-${id === "seeker" ? "talent" : "hiring-lead"}`}
            onClick={() => !active && onChange(id)}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              active ? "text-slate-900" : "text-slate-500"
            }`}
          >
            {active && (
              <motion.span
                layoutId="persona-pill"
                className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            <Icon size={16} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
