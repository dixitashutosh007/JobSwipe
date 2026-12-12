"use client";

import type { JobCardModel, TalentCardModel } from "@/lib/matching/deck";
import { BottomSheet } from "../BottomSheet";
import { FitmentBadge, LocationPill, PromptBlock, SkillChip } from "../ui";

type Card = { kind: "job"; card: JobCardModel } | { kind: "talent"; card: TalentCardModel };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2.5 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{value || "—"}</span>
    </div>
  );
}

export function DetailsSheet({ item, open, onClose }: { item: Card | null; open: boolean; onClose: () => void }) {
  const title = !item ? "" : item.kind === "job" ? item.card.job.roleTitle : item.card.seeker.name;
  return (
    <BottomSheet open={open && !!item} onClose={onClose} title={title} testId="details-sheet">
      {item?.kind === "job" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <FitmentBadge score={item.card.fitment} />
            <LocationPill city={item.card.job.city} mode={item.card.job.workMode} />
          </div>
          <div>
            <Row label="Company" value={item.card.job.companyName} />
            <Row label="Hiring lead" value={item.card.job.recruiterName} />
            <Row label="Compensation" value={item.card.job.salaryBand} />
            <Row label="Experience" value={`${item.card.job.minExperience}–${item.card.job.maxExperience} years`} />
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Must-have skills</p>
            <div className="flex flex-wrap gap-1.5">
              {item.card.job.mustHaveSkills.map((s) => (
                <SkillChip key={s} label={s} highlight={item.card.matchedSkills.includes(s)} />
              ))}
            </div>
          </div>
          {item.card.job.highlights.map((h) => (
            <PromptBlock key={h.prompt} {...h} />
          ))}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Full description</p>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700" data-testid="details-description">
              {item.card.job.fullDescription}
            </p>
          </div>
        </div>
      )}
      {item?.kind === "talent" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <FitmentBadge score={item.card.fitment} />
            <LocationPill city={item.card.seeker.currentCity} mode={item.card.seeker.workMode} />
          </div>
          <p className="text-[15px] font-medium text-slate-700">{item.card.seeker.headline}</p>
          <div>
            <Row label="Target role" value={item.card.seeker.targetRole} />
            <Row label="Experience" value={`${item.card.seeker.experienceYears} years`} />
            <Row label="Expected salary" value={item.card.seeker.expectedSalary} />
            <Row label="Notice period" value={item.card.seeker.noticePeriod} />
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Skills (core specialties first)</p>
            <div className="flex flex-wrap gap-1.5">
              {item.card.seeker.skills.map((s) => (
                <SkillChip key={s.name} label={s.name} core={s.core} highlight={item.card.matchedSkills.includes(s.name)} />
              ))}
            </div>
          </div>
          {item.card.seeker.highlights.map((h) => (
            <PromptBlock key={h.prompt} {...h} />
          ))}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">About</p>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700" data-testid="details-description">
              {item.card.seeker.bio || "No bio yet."}
            </p>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
