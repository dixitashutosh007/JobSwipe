"use client";

import { Briefcase, ChevronUp, Clock, Sparkles, Wallet } from "lucide-react";
import type { JobCardModel, TalentCardModel } from "@/lib/matching/deck";
import { normalizeSkill } from "@/lib/matching/fitment";
import { Avatar, FitmentBadge, LocationPill, LogoMark, PromptBlock, SkillChip } from "../ui";

function DetailsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      data-testid="card-view-full-details"
      onClick={onClick}
      onPointerDownCapture={(e) => e.stopPropagation()}
      className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-indigo-600 transition active:scale-[0.98]"
    >
      <ChevronUp size={16} /> View Full Details
    </button>
  );
}

export function JobCardContent({ card, onDetails }: { card: JobCardModel; onDetails: () => void }) {
  const { job, fitment, matchedSkills, hiringTeamInterested } = card;
  const matched = new Set(matchedSkills.map(normalizeSkill));
  return (
    <div className="no-scrollbar h-full overflow-y-auto overscroll-contain pb-28">
      <div className="bg-gradient-to-b from-indigo-50/80 to-white px-5 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <LogoMark name={job.companyName} size={52} />
          <div className="flex flex-col items-end gap-1.5">
            <FitmentBadge score={fitment} testId="card-fitment" />
            {hiringTeamInterested && (
              <span
                data-testid="badge-hiring-team-interested"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm"
              >
                <Sparkles size={12} /> Hiring Team Interested
              </span>
            )}
          </div>
        </div>
        <h2 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight text-slate-900" data-testid="card-title">
          {job.roleTitle}
        </h2>
        <p className="mt-0.5 text-[15px] font-medium text-slate-500">
          {job.companyName} · {job.recruiterName}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            <Wallet size={12} />
            {job.salaryBand}
          </span>
          <LocationPill city={job.city} mode={job.workMode} />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            <Briefcase size={12} />
            {job.minExperience}–{job.maxExperience} yrs
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.mustHaveSkills.map((s) => (
            <SkillChip key={s} label={s} highlight={matched.has(normalizeSkill(s))} />
          ))}
        </div>
      </div>

      <div className="space-y-3 px-5 pt-2">
        <p className="text-[15px] leading-relaxed text-slate-700">{job.pitch}</p>
        {job.highlights.slice(0, 2).map((h) => (
          <PromptBlock key={h.prompt} prompt={h.prompt} answer={h.answer} />
        ))}
        <DetailsButton onClick={onDetails} />
      </div>
    </div>
  );
}

export function TalentCardContent({ card, onDetails }: { card: TalentCardModel; onDetails: () => void }) {
  const { seeker, fitment, matchedSkills } = card;
  const matched = new Set(matchedSkills.map(normalizeSkill));
  const top = seeker.skills.slice(0, 6);
  return (
    <div className="no-scrollbar h-full overflow-y-auto overscroll-contain pb-28">
      <div className="bg-gradient-to-b from-emerald-50/70 to-white px-5 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <Avatar name={seeker.name} url={seeker.avatarUrl} size={64} />
          <FitmentBadge score={fitment} testId="card-fitment" />
        </div>
        <h2 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight text-slate-900" data-testid="card-title">
          {seeker.name}
        </h2>
        <p className="mt-0.5 text-[15px] font-medium text-slate-500">{seeker.headline}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {seeker.expectedSalary && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Wallet size={12} />
              {seeker.expectedSalary}
            </span>
          )}
          <LocationPill city={seeker.currentCity} mode={seeker.workMode} />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            <Briefcase size={12} />
            {seeker.experienceYears} yrs
          </span>
          {seeker.noticePeriod && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              <Clock size={12} />
              {seeker.noticePeriod}
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {top.map((s) => (
            <SkillChip key={s.name} label={s.name} core={s.core} highlight={matched.has(normalizeSkill(s.name))} />
          ))}
        </div>
      </div>

      <div className="space-y-3 px-5 pt-2">
        {seeker.highlights.slice(0, 2).map((h) => (
          <PromptBlock key={h.prompt} prompt={h.prompt} answer={h.answer} />
        ))}
        <DetailsButton onClick={onDetails} />
      </div>
    </div>
  );
}
