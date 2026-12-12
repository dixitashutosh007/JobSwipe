// Deck builders: apply hard filters, exclude already-swiped cards, rank by priority + fitment.
import type { Job, Swipe, UserProfile } from "@/types/domain";
import { computeFitment, passesHardFilters } from "./fitment";

export interface JobCardModel {
  job: Job;
  fitment: number;
  matchedSkills: string[];
  /** Asymmetric priority: the hiring lead already right-swiped this seeker for this job. */
  hiringTeamInterested: boolean;
}

export interface TalentCardModel {
  seeker: UserProfile;
  fitment: number;
  matchedSkills: string[];
}

/** Discover deck for a seeker. Boosted ("Hiring Team Interested") cards first, then fitment desc. */
export function buildSeekerDeck(seeker: UserProfile, jobs: Job[], swipes: Swipe[]): JobCardModel[] {
  const swipedJobs = new Set(swipes.filter((s) => s.actorId === seeker.uid).map((s) => s.jobId));
  const interested = new Set(
    swipes
      .filter((s) => s.targetId === seeker.uid && s.direction === "right" && s.actorId !== seeker.uid)
      .map((s) => s.jobId),
  );

  return jobs
    .filter((j) => j.isActive && !swipedJobs.has(j.jobId) && passesHardFilters(seeker, j))
    .map((job) => {
      const f = computeFitment(seeker, job);
      return {
        job,
        fitment: f.score,
        matchedSkills: f.matchedSkills,
        hiringTeamInterested: interested.has(job.jobId),
      };
    })
    .sort(
      (a, b) =>
        Number(b.hiringTeamInterested) - Number(a.hiringTeamInterested) ||
        b.fitment - a.fitment ||
        a.job.jobId.localeCompare(b.job.jobId),
    );
}

/** Discover deck for a hiring lead, scoped to one active job. */
export function buildRecruiterDeck(
  recruiterId: string,
  job: Job,
  seekers: UserProfile[],
  swipes: Swipe[],
): TalentCardModel[] {
  const swiped = new Set(
    swipes.filter((s) => s.actorId === recruiterId && s.jobId === job.jobId).map((s) => s.targetId),
  );
  return seekers
    .filter((s) => s.uid !== recruiterId && !swiped.has(s.uid) && passesHardFilters(s, job))
    .map((seeker) => {
      const f = computeFitment(seeker, job);
      return { seeker, fitment: f.score, matchedSkills: f.matchedSkills };
    })
    .sort((a, b) => b.fitment - a.fitment || a.seeker.uid.localeCompare(b.seeker.uid));
}

/** True when the counter-party has already right-swiped, so a right swipe now creates a match. */
export function isMutual(
  swipes: Swipe[],
  seekerId: string,
  recruiterId: string,
  jobId: string,
): boolean {
  const seekerRight = swipes.some(
    (s) => s.actorId === seekerId && s.jobId === jobId && s.targetId === jobId && s.direction === "right",
  );
  const recruiterRight = swipes.some(
    (s) => s.actorId === recruiterId && s.jobId === jobId && s.targetId === seekerId && s.direction === "right",
  );
  return seekerRight && recruiterRight;
}
