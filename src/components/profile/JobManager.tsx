"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { LIMITS, type Job, type UserProfile } from "@/types/domain";
import { BottomSheet } from "../BottomSheet";
import { useApp } from "../AppProvider";
import { LocationPill } from "../ui";
import { Field, inputCls, Section, splitList, WorkModePicker } from "./fields";

const emptyJob = (me: UserProfile): Job => ({
  jobId: "",
  recruiterId: me.uid,
  recruiterName: me.name,
  companyName: me.headline.split("·").pop()?.trim() || "",
  roleTitle: "",
  isActive: true,
  city: me.currentCity,
  workMode: "Hybrid",
  minExperience: 2,
  maxExperience: 6,
  mustHaveSkills: [],
  salaryBand: "",
  pitch: "",
  highlights: [
    { prompt: "What You'll Own", answer: "" },
    { prompt: "Why Now", answer: "" },
  ],
  fullDescription: "",
});

function JobEditor({ initial, onDone }: { initial: Job; onDone: () => void }) {
  const { backend, showToast } = useApp();
  const [j, setJ] = useState<Job>(initial);
  const [skillsText, setSkillsText] = useState(initial.mustHaveSkills.join(", "));
  const set = <K extends keyof Job>(k: K, v: Job[K]) => setJ((x) => ({ ...x, [k]: v }));

  const valid = j.roleTitle.trim() && j.companyName.trim() && splitList(skillsText).length > 0;

  const save = async () => {
    if (!backend || !valid) return;
    await backend.saveJob({
      ...j,
      mustHaveSkills: splitList(skillsText).slice(0, LIMITS.mustHaveSkills),
      maxExperience: Math.max(j.minExperience, j.maxExperience),
    });
    showToast(initial.jobId ? "Role updated" : "Role created");
    onDone();
  };

  return (
    <div className="space-y-3" data-testid="job-editor">
      <Field label="Role title">
        <input data-testid="job-title" className={inputCls} value={j.roleTitle} onChange={(e) => set("roleTitle", e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Company">
          <input data-testid="job-company" className={inputCls} value={j.companyName} onChange={(e) => set("companyName", e.target.value)} />
        </Field>
        <Field label="City">
          <input data-testid="job-city" className={inputCls} value={j.city} onChange={(e) => set("city", e.target.value)} />
        </Field>
        <Field label="Min exp (yrs)">
          <input
            data-testid="job-min-exp"
            type="number"
            min={0}
            className={inputCls}
            value={j.minExperience}
            onChange={(e) => set("minExperience", Math.max(0, Number(e.target.value) || 0))}
          />
        </Field>
        <Field label="Max exp (yrs)">
          <input
            data-testid="job-max-exp"
            type="number"
            min={0}
            className={inputCls}
            value={j.maxExperience}
            onChange={(e) => set("maxExperience", Math.max(0, Number(e.target.value) || 0))}
          />
        </Field>
      </div>
      <Field label="Work mode">
        <WorkModePicker testId="job-workmode" value={j.workMode} onChange={(m) => set("workMode", m)} />
      </Field>
      <Field label="Salary band">
        <input data-testid="job-salary" className={inputCls} value={j.salaryBand} onChange={(e) => set("salaryBand", e.target.value)} />
      </Field>
      <Field label="Must-have skills" hint={`comma-separated, max ${LIMITS.mustHaveSkills}`}>
        <input data-testid="job-skills" className={inputCls} value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
      </Field>
      <Field label="Pitch" hint={`${j.pitch.length}/${LIMITS.pitch}`}>
        <textarea
          data-testid="job-pitch"
          rows={3}
          maxLength={LIMITS.pitch}
          className={`${inputCls} resize-none`}
          value={j.pitch}
          onChange={(e) => set("pitch", e.target.value)}
        />
      </Field>
      {j.highlights.slice(0, 2).map((h, i) => (
        <Field key={i} label={h.prompt} hint={`${h.answer.length}/${LIMITS.highlightAnswer}`}>
          <textarea
            data-testid={`job-highlight-${i}`}
            rows={2}
            maxLength={LIMITS.highlightAnswer}
            className={`${inputCls} resize-none`}
            value={h.answer}
            onChange={(e) =>
              setJ((x) => {
                const hs = [...x.highlights];
                hs[i] = { ...hs[i], answer: e.target.value };
                return { ...x, highlights: hs };
              })
            }
          />
        </Field>
      ))}
      <Field label="Full description">
        <textarea
          data-testid="job-description"
          rows={5}
          className={`${inputCls} resize-none`}
          value={j.fullDescription}
          onChange={(e) => set("fullDescription", e.target.value)}
        />
      </Field>
      <button
        type="button"
        data-testid="job-save"
        disabled={!valid}
        onClick={() => void save()}
        className="w-full rounded-2xl bg-indigo-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
      >
        {initial.jobId ? "Save changes" : "Create role"}
      </button>
    </div>
  );
}

/** Multi-job creator / toggle manager for Hiring Leads. */
export function JobManager({ me }: { me: UserProfile }) {
  const { backend, myJobs, setActiveJobId, setTab } = useApp();
  const [editing, setEditing] = useState<Job | null>(null);

  return (
    <Section
      title={`Your roles (${myJobs.filter((j) => j.isActive).length} active)`}
      action={
        <button
          type="button"
          data-testid="job-create"
          onClick={() => setEditing(emptyJob(me))}
          className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Plus size={14} /> New role
        </button>
      }
    >
      <ul className="space-y-2.5" data-testid="job-list">
        {myJobs.length === 0 && <li className="text-sm text-slate-500">No roles yet. Create your first one.</li>}
        {myJobs.map((j) => (
          <li key={j.jobId} className="rounded-2xl border border-slate-200 p-3" data-testid={`job-row-${j.jobId}`}>
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                className="min-w-0 text-left"
                onClick={() => {
                  if (!j.isActive) return;
                  setActiveJobId(j.jobId);
                  setTab("discover");
                }}
              >
                <p className={`truncate font-semibold ${j.isActive ? "text-slate-900" : "text-slate-400"}`}>{j.roleTitle}</p>
                <p className="truncate text-xs text-slate-500">
                  {j.companyName} · {j.salaryBand || "No band"}
                </p>
              </button>
              <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  data-testid={`job-toggle-${j.jobId}`}
                  checked={j.isActive}
                  onChange={(e) => backend && void backend.setJobActive(j.jobId, e.target.checked)}
                />
                <span className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-emerald-500" />
                <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                <span className="sr-only">Active</span>
              </label>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <LocationPill city={j.city} mode={j.workMode} />
              <button
                type="button"
                data-testid={`job-edit-${j.jobId}`}
                onClick={() => setEditing(j)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
              >
                <Pencil size={12} /> Edit
              </button>
            </div>
          </li>
        ))}
      </ul>

      <BottomSheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.jobId ? "Edit role" : "New role"}
        testId="job-editor-sheet"
      >
        {editing && <JobEditor key={editing.jobId || "new"} initial={editing} onDone={() => setEditing(null)} />}
      </BottomSheet>
    </Section>
  );
}
