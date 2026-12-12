"use client";

import { FlaskConical, LogOut, RefreshCcw } from "lucide-react";
import { SEED_RECRUITERS, SEED_SEEKERS } from "@/data/seed";
import { useApp } from "../AppProvider";
import { Avatar } from "../ui";
import { Section } from "./fields";
import { JobManager } from "./JobManager";
import { PersonaSwitcher } from "./PersonaSwitcher";
import { SeekerProfileEditor } from "./SeekerProfileEditor";

function DemoTools() {
  const { backend, persona, showToast } = useApp();
  if (!backend || backend.mode !== "demo" || !backend.demoIdentities || !backend.setDemoIdentity) return null;
  const ids = backend.demoIdentities();
  const list = persona === "seeker" ? SEED_SEEKERS : SEED_RECRUITERS;
  const current = persona === "seeker" ? ids.seekerId : ids.recruiterId;

  return (
    <Section
      title="Demo tools"
      action={<FlaskConical size={16} className="text-indigo-500" />}
    >
      <p className="mb-2 text-xs text-slate-500">
        Act as any seeded {persona === "seeker" ? "talent" : "hiring lead"}. Data persists in this browser&apos;s
        localStorage and syncs across tabs.
      </p>
      <select
        data-testid="demo-identity-select"
        value={current}
        onChange={(e) => backend.setDemoIdentity?.(persona, e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium"
      >
        {list.map((u) => (
          <option key={u.uid} value={u.uid}>
            {u.name} · {u.headline}
          </option>
        ))}
      </select>
      <button
        type="button"
        data-testid="demo-reset"
        onClick={async () => {
          await backend.resetDemo?.();
          Object.keys(localStorage)
            .filter((k) => k.startsWith("jobswipe-seen-matches-"))
            .forEach((k) => localStorage.removeItem(k));
          showToast("Demo data reset");
        }}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700"
      >
        <RefreshCcw size={14} /> Reset demo data
      </button>
    </Section>
  );
}

export function ProfileTab() {
  const { me, persona, switchPersona, backend, authUser } = useApp();
  if (!me) return null;

  return (
    <div className="no-scrollbar h-full overflow-y-auto px-4 pb-8 pt-3" data-testid="profile-tab">
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={me.name} url={me.avatarUrl} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-extrabold text-slate-900" data-testid="profile-display-name">
            {me.name}
          </h1>
          <p className="truncate text-sm text-slate-500">{me.headline || authUser?.email}</p>
        </div>
        {backend?.mode === "firebase" && (
          <button
            type="button"
            aria-label="Sign out"
            data-testid="sign-out"
            onClick={() => void backend.signOut()}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
          >
            <LogOut size={20} />
          </button>
        )}
      </div>

      <div className="space-y-4">
        <Section title="I'm using JobSwipe as">
          <PersonaSwitcher value={persona} onChange={(p) => void switchPersona(p)} />
        </Section>

        {persona === "seeker" ? (
          <SeekerProfileEditor key={me.uid} profile={me} />
        ) : (
          <JobManager me={me} />
        )}

        <DemoTools />
      </div>
    </div>
  );
}
