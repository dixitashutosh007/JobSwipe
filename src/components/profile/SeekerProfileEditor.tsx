"use client";

import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { LIMITS, type Highlight, type UserProfile } from "@/types/domain";
import { useApp } from "../AppProvider";
import { Field, inputCls, Section, splitList, WorkModePicker } from "./fields";

export function SeekerProfileEditor({ profile }: { profile: UserProfile }) {
  const { backend, showToast } = useApp();
  const [p, setP] = useState<UserProfile>(profile);
  const [skillsText, setSkillsText] = useState(profile.skills.map((s) => s.name).join(", "));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof UserProfile>(k: K, v: UserProfile[K]) => setP((x) => ({ ...x, [k]: v }));
  const setHighlight = (i: number, patch: Partial<Highlight>) =>
    setP((x) => {
      const hs = [...x.highlights];
      while (hs.length < 2) hs.push({ prompt: "", answer: "" });
      hs[i] = { ...hs[i], ...patch };
      return { ...x, highlights: hs };
    });

  const save = async () => {
    if (!backend) return;
    setSaving(true);
    const names = splitList(skillsText).slice(0, LIMITS.skills);
    const skills = names.map((name, i) => ({ name, core: i < LIMITS.coreSkills }));
    await backend.updateProfile(p.uid, { ...p, skills, highlights: p.highlights.slice(0, 2) });
    setSaving(false);
    showToast("Profile saved");
  };

  const hs = [...p.highlights, { prompt: "", answer: "" }, { prompt: "", answer: "" }].slice(0, 2);

  return (
    <Section title="Talent profile">
      <div className="space-y-3" data-testid="seeker-profile-editor">
        <Field label="Name">
          <input data-testid="profile-name" className={inputCls} value={p.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Headline">
          <input data-testid="profile-headline" className={inputCls} value={p.headline} onChange={(e) => set("headline", e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target role">
            <input data-testid="profile-target-role" className={inputCls} value={p.targetRole} onChange={(e) => set("targetRole", e.target.value)} />
          </Field>
          <Field label="City">
            <input data-testid="profile-city" className={inputCls} value={p.currentCity} onChange={(e) => set("currentCity", e.target.value)} />
          </Field>
          <Field label="Experience (yrs)">
            <input
              data-testid="profile-experience"
              type="number"
              min={0}
              max={50}
              className={inputCls}
              value={p.experienceYears}
              onChange={(e) => set("experienceYears", Math.max(0, Number(e.target.value) || 0))}
            />
          </Field>
          <Field label="Notice period">
            <input data-testid="profile-notice" className={inputCls} value={p.noticePeriod} onChange={(e) => set("noticePeriod", e.target.value)} />
          </Field>
        </div>
        <Field label="Expected salary">
          <input data-testid="profile-salary" className={inputCls} value={p.expectedSalary} onChange={(e) => set("expectedSalary", e.target.value)} />
        </Field>
        <Field label="Work mode">
          <WorkModePicker testId="profile-workmode" value={p.workMode} onChange={(m) => set("workMode", m)} />
        </Field>
        <Field label="Skills" hint={`comma-separated, max ${LIMITS.skills}; first ${LIMITS.coreSkills} are core`}>
          <input data-testid="profile-skills" className={inputCls} value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
        </Field>
        {hs.map((h, i) => (
          <div key={i} className="space-y-2 rounded-2xl bg-slate-50 p-3">
            <input
              data-testid={`profile-highlight-${i}-prompt`}
              className={`${inputCls} text-sm font-semibold text-indigo-700`}
              placeholder={i === 0 ? "Signature Win" : "I'm at my best when"}
              value={h.prompt}
              onChange={(e) => setHighlight(i, { prompt: e.target.value })}
            />
            <textarea
              data-testid={`profile-highlight-${i}-answer`}
              className={`${inputCls} resize-none`}
              rows={2}
              maxLength={LIMITS.highlightAnswer}
              placeholder="Your answer"
              value={h.answer}
              onChange={(e) => setHighlight(i, { answer: e.target.value })}
            />
            <p className="text-right text-[11px] text-slate-400">
              {h.answer.length}/{LIMITS.highlightAnswer}
            </p>
          </div>
        ))}
        <Field label="Bio">
          <textarea data-testid="profile-bio" rows={3} className={`${inputCls} resize-none`} value={p.bio} onChange={(e) => set("bio", e.target.value)} />
        </Field>
        <button
          type="button"
          data-testid="profile-save"
          onClick={() => void save()}
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
          Save profile
        </button>
      </div>
    </Section>
  );
}
