// Deterministic matching & fitment engine. Pure functions only: no I/O, no Date.now().
import type { Job, UserProfile, WorkMode } from "@/types/domain";

export const WEIGHTS = { skills: 50, experience: 25, location: 25 } as const;
export const CORE_SKILL_MULTIPLIER = 1.5;
/** Seekers may be at most this many years below a job's minExperience. */
export const EXPERIENCE_GRACE_YEARS = 1;

export type DealBreaker = "work-mode" | "city" | "experience" | "skills";

export interface HardFilterResult {
  pass: boolean;
  reasons: DealBreaker[];
}

export interface FitmentBreakdown {
  score: number;
  skills: number;
  experience: number;
  location: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export const normalizeSkill = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");
export const normalizeCity = (s: string) => s.trim().toLowerCase();

/**
 * Which job work modes a seeker preference accepts.
 * Remote seekers want Remote only; Hybrid seekers accept Remote or Hybrid;
 * On-site seekers accept anything.
 */
const ACCEPTED_MODES: Record<WorkMode, WorkMode[]> = {
  Remote: ["Remote"],
  Hybrid: ["Remote", "Hybrid"],
  "On-site": ["Remote", "Hybrid", "On-site"],
};

export function isWorkModeCompatible(seekerMode: WorkMode, jobMode: WorkMode): boolean {
  return ACCEPTED_MODES[seekerMode].includes(jobMode);
}

function skillIndex(seeker: UserProfile): Map<string, boolean> {
  const idx = new Map<string, boolean>();
  for (const s of seeker.skills) idx.set(normalizeSkill(s.name), s.core);
  return idx;
}

/** Pre-swipe deal-breakers. Cards failing any of these never enter a deck. */
export function evaluateHardFilters(seeker: UserProfile, job: Job): HardFilterResult {
  const reasons: DealBreaker[] = [];

  if (!isWorkModeCompatible(seeker.workMode, job.workMode)) reasons.push("work-mode");

  if (job.workMode !== "Remote" && normalizeCity(seeker.currentCity) !== normalizeCity(job.city)) {
    reasons.push("city");
  }

  if (seeker.experienceYears < job.minExperience - EXPERIENCE_GRACE_YEARS) reasons.push("experience");

  if (job.mustHaveSkills.length > 0) {
    const idx = skillIndex(seeker);
    const overlap = job.mustHaveSkills.some((s) => idx.has(normalizeSkill(s)));
    if (!overlap) reasons.push("skills");
  }

  return { pass: reasons.length === 0, reasons };
}

export function passesHardFilters(seeker: UserProfile, job: Job): boolean {
  return evaluateHardFilters(seeker, job).pass;
}

/** 0..1. Each matched must-have earns 1 (or 1.5 when it is a core specialty) out of 1.5. */
export function skillComponent(seeker: UserProfile, job: Job) {
  const idx = skillIndex(seeker);
  const matched: string[] = [];
  const missing: string[] = [];
  let points = 0;
  for (const req of job.mustHaveSkills) {
    const key = normalizeSkill(req);
    if (idx.has(key)) {
      matched.push(req);
      points += idx.get(key) ? CORE_SKILL_MULTIPLIER : 1;
    } else {
      missing.push(req);
    }
  }
  const max = job.mustHaveSkills.length * CORE_SKILL_MULTIPLIER;
  return { ratio: max === 0 ? 1 : points / max, matched, missing };
}

/** 0..1. In band = 1; 1yr under = 0.5; overqualified decays 0.1/yr down to 0.5. */
export function experienceComponent(seeker: UserProfile, job: Job): number {
  const y = seeker.experienceYears;
  if (y >= job.minExperience && y <= job.maxExperience) return 1;
  if (y < job.minExperience) {
    const gap = job.minExperience - y;
    return gap <= EXPERIENCE_GRACE_YEARS ? 1 - 0.5 * gap : 0;
  }
  const over = y - job.maxExperience;
  return Math.max(0.5, 1 - 0.1 * over);
}

/** 0..1. Half for work-mode (exact 0.5, compatible 0.3), half for city (same city or remote role). */
export function locationComponent(seeker: UserProfile, job: Job): number {
  let mode = 0;
  if (seeker.workMode === job.workMode) mode = 0.5;
  else if (isWorkModeCompatible(seeker.workMode, job.workMode)) mode = 0.3;

  const sameCity = normalizeCity(seeker.currentCity) === normalizeCity(job.city);
  const city = job.workMode === "Remote" || sameCity ? 0.5 : 0;
  return mode + city;
}

/** Deterministic weighted fitment score, integer 0–100. */
export function computeFitment(seeker: UserProfile, job: Job): FitmentBreakdown {
  const sk = skillComponent(seeker, job);
  const skills = sk.ratio * WEIGHTS.skills;
  const experience = experienceComponent(seeker, job) * WEIGHTS.experience;
  const location = locationComponent(seeker, job) * WEIGHTS.location;
  const score = Math.round(Math.min(100, Math.max(0, skills + experience + location)));
  return {
    score,
    skills: Math.round(skills),
    experience: Math.round(experience),
    location: Math.round(location),
    matchedSkills: sk.matched,
    missingSkills: sk.missing,
  };
}

export function fitmentScore(seeker: UserProfile, job: Job): number {
  return computeFitment(seeker, job).score;
}

export function fitmentTone(score: number): "high" | "mid" | "low" {
  if (score >= 75) return "high";
  if (score >= 50) return "mid";
  return "low";
}
