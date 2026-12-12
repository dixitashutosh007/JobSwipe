// Canonical Firestore data models. Keep in sync with AGENTS.md §Firestore schema.

export type Persona = "seeker" | "recruiter";
export type WorkMode = "Remote" | "Hybrid" | "On-site";
export type SwipeDirection = "left" | "right";

/** Epoch milliseconds. Firestore Timestamps are converted at the service boundary. */
export type Millis = number;

export interface Highlight {
  prompt: string;
  /** Max 160 chars. */
  answer: string;
}

export interface Skill {
  name: string;
  /** Top 4 skills are core specialties (1.5x weight in fitment). */
  core: boolean;
}

/** users/{uid} */
export interface UserProfile {
  uid: string;
  name: string;
  avatarUrl: string;
  headline: string;
  currentCity: string;
  activeRole: Persona;
  targetRole: string;
  experienceYears: number;
  workMode: WorkMode;
  expectedSalary: string;
  noticePeriod: string;
  /** Up to 8, top 4 marked core. */
  skills: Skill[];
  /** Exactly 2 prompt/answer pairs. */
  highlights: Highlight[];
  bio: string;
}

/** jobs/{jobId} */
export interface Job {
  jobId: string;
  recruiterId: string;
  recruiterName: string;
  companyName: string;
  roleTitle: string;
  isActive: boolean;
  city: string;
  workMode: WorkMode;
  minExperience: number;
  maxExperience: number;
  /** Up to 5. */
  mustHaveSkills: string[];
  salaryBand: string;
  /** Max 220 chars. */
  pitch: string;
  highlights: Highlight[];
  fullDescription: string;
}

/** swipes/{swipeId} — swipeId = `${actorId}_${targetId}_${jobId}` */
export interface Swipe {
  actorId: string;
  /** Seeker swipe: target = jobId. Recruiter swipe: target = seeker uid. */
  targetId: string;
  jobId: string;
  direction: SwipeDirection;
  createdAt: Millis;
}

/** matches/{matchId} — matchId = `${jobId}_${seekerId}` */
export interface Match {
  matchId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  recruiterId: string;
  seekerId: string;
  fitmentScore: number;
  createdAt: Millis;
  lastMessage: string;
  /** Denormalized for list rendering. */
  seekerName?: string;
  seekerAvatarUrl?: string;
  recruiterName?: string;
  lastMessageAt?: Millis;
  /** uid -> unread message count for that participant. */
  unreadCounts?: Record<string, number>;
}

/** matches/{matchId}/messages/{messageId} */
export interface Message {
  messageId: string;
  senderId: string;
  text: string;
  createdAt: Millis;
  read: boolean;
}

export const LIMITS = {
  skills: 8,
  coreSkills: 4,
  mustHaveSkills: 5,
  highlightAnswer: 160,
  pitch: 220,
} as const;

export const swipeId = (actorId: string, targetId: string, jobId: string) =>
  `${actorId}_${targetId}_${jobId}`;
export const matchIdFor = (jobId: string, seekerId: string) => `${jobId}_${seekerId}`;
